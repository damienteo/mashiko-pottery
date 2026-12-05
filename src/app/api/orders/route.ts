import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuthUser } from '@/lib/auth/apiAuth'
import { handleApiError, parseJsonBody } from '@/lib/api/apiRoute'
import { jsonErrorResponse } from '@/lib/errors/jsonErrorResponse'
import { asLocalized, localizedText } from '@/lib/catalog/serialize'
import { parseCartLocale } from '@/lib/cart/cartValidation'
import {
  calculateGiftFee,
  calculateShippingFee,
  getPaymentGateway,
} from '@/lib/payments'
import { sendOrderConfirmationEmail } from '@/lib/email/orderEmails'
import {
  formatOrderNumber,
  formatShippingAddress,
  parseCheckoutBody,
} from '@/lib/orders/checkoutValidation'
import { computePromoDiscount, isPromoValidNow } from '@/lib/orders/promo'
import { revalidateCatalog } from '@/lib/catalog/revalidate'

export async function GET(req: NextRequest) {
  try {
    const user = await requireAuthUser()
    const locale = parseCartLocale(req.nextUrl.searchParams.get('locale'))
    const orders = await prisma.order.findMany({
      where: { userId: user.id },
      include: {
        items: {
          include: {
            product: {
              select: { id: true, title: true, mainImage: true },
            },
          },
        },
      },
      orderBy: { id: 'desc' },
    })

    const payload = orders.map((order) => ({
      id: order.id,
      orderNumber: formatOrderNumber(order.id),
      status: order.status,
      total: order.total,
      address: order.address,
      trackingNumber: order.trackingNumber,
      items: order.items.map((item) => ({
        id: item.id,
        productId: item.productId,
        quantity: item.quantity,
        price: item.price,
        title:
          localizedText(asLocalized(item.product?.title), locale) ||
          `Product #${item.productId}`,
        image: item.product?.mainImage ?? null,
      })),
    }))

    return NextResponse.json(payload, { status: 200 })
  } catch (err) {
    return handleApiError(
      err,
      'Failed to fetch orders',
      'Error fetching orders:'
    )
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuthUser()
    const body = await parseJsonBody(req)
    const parsed = parseCheckoutBody(body)
    if (!parsed) {
      return jsonErrorResponse('Invalid checkout payload', 400)
    }

    const locale = parseCartLocale(req.nextUrl.searchParams.get('locale'))
    const productIds = [...new Set(parsed.items.map((item) => item.id))]

    const products = await prisma.product.findMany({
      where: { id: { in: productIds }, isDraft: false },
      select: { id: true, title: true, price: true, stock: true },
    })
    const productMap = new Map(products.map((p) => [p.id, p]))

    const verifiedItems: {
      productId: number
      title: string
      unitPrice: number
      quantity: number
    }[] = []

    for (const item of parsed.items) {
      const product = productMap.get(item.id)
      if (!product || typeof product.price !== 'number') {
        return jsonErrorResponse(`Product ${item.id} not found`, 404)
      }
      if (typeof product.stock === 'number' && product.stock < item.quantity) {
        return jsonErrorResponse(
          `Insufficient stock for product ${item.id}`,
          409
        )
      }
      verifiedItems.push({
        productId: product.id,
        title:
          localizedText(asLocalized(product.title), locale) ||
          `Product #${product.id}`,
        unitPrice: product.price,
        quantity: item.quantity,
      })
    }

    const subtotal = verifiedItems.reduce(
      (sum, item) => sum + item.unitPrice * item.quantity,
      0
    )

    let appliedPromo: {
      id: number
      code: string
      usageLimit: number | null
    } | null = null
    let discountAmount = 0
    if (parsed.promoCode) {
      const promo = await prisma.promoCode.findUnique({
        where: { code: parsed.promoCode },
      })
      if (!isPromoValidNow(promo)) {
        return jsonErrorResponse('Invalid or expired promo code', 400)
      }
      discountAmount = computePromoDiscount(promo, subtotal)
      appliedPromo = {
        id: promo.id,
        code: promo.code,
        usageLimit: promo.usageLimit,
      }
    }

    const shippingFee = calculateShippingFee(subtotal, parsed.shippingMethod)
    const giftFee = calculateGiftFee(parsed.giftOptions)
    const totalAmount = Math.max(
      0,
      subtotal - discountAmount + shippingFee + giftFee
    )

    const gateway = getPaymentGateway()
    const payment = await gateway.createAndConfirmPayment({
      orderReference: `TMP-${Date.now()}`,
      amountYen: totalAmount,
      currency: 'jpy',
      method: parsed.paymentMethod,
      customerEmail: user.email ?? '',
      shippingAddress: parsed.shippingAddress,
      paymentDetails: parsed.paymentDetails,
      stripePaymentMethodId: parsed.stripePaymentMethodId,
    })

    const orderStatus =
      payment.status === 'succeeded' ? 'Processing' : 'Pending'

    const created = await prisma.$transaction(async (tx) => {
      if (appliedPromo) {
        const promoUpdate = await tx.promoCode.updateMany({
          where: {
            id: appliedPromo.id,
            ...(typeof appliedPromo.usageLimit === 'number'
              ? { usedCount: { lt: appliedPromo.usageLimit } }
              : {}),
          },
          data: { usedCount: { increment: 1 } },
        })
        if (promoUpdate.count === 0) {
          throw new Error('PROMO_USAGE_EXCEEDED')
        }
      }

      const order = await tx.order.create({
        data: {
          userId: user.id,
          status: orderStatus,
          total: totalAmount,
          address: formatShippingAddress(
            parsed.shippingAddress,
            parsed.giftOptions
          ),
          items: {
            create: verifiedItems.map((item) => ({
              productId: item.productId,
              quantity: item.quantity,
              price: item.unitPrice,
            })),
          },
        },
        select: { id: true },
      })

      await tx.cartItem.deleteMany({ where: { userId: user.id } })

      if (payment.mode === 'live') {
        for (const item of verifiedItems) {
          const stockUpdate = await tx.product.updateMany({
            where: { id: item.productId, stock: { gte: item.quantity } },
            data: { stock: { decrement: item.quantity } },
          })
          if (stockUpdate.count === 0) {
            throw new Error('INSUFFICIENT_STOCK')
          }
        }
      }

      return order
    })

    if (payment.mode === 'live') {
      for (const item of verifiedItems) {
        revalidateCatalog({ productId: item.productId })
      }
    }

    if (user.email) {
      void sendOrderConfirmationEmail({
        to: user.email,
        orderNumber: formatOrderNumber(created.id),
        totalYen: totalAmount,
      })
    }

    return NextResponse.json(
      {
        id: String(created.id),
        orderNumber: formatOrderNumber(created.id),
        status: orderStatus,
        mode: payment.mode,
        payment,
        shippingMethod: parsed.shippingMethod,
        shippingAddress: parsed.shippingAddress,
        items: verifiedItems,
        subtotal,
        discountAmount,
        promoCode: appliedPromo?.code ?? null,
        shippingFee,
        giftFee,
        totalAmount,
        createdAt: new Date().toISOString(),
      },
      { status: 201 }
    )
  } catch (err) {
    if (err instanceof Error && err.message === 'PROMO_USAGE_EXCEEDED') {
      return jsonErrorResponse('Invalid or expired promo code', 400)
    }
    if (err instanceof Error && err.message === 'INSUFFICIENT_STOCK') {
      return jsonErrorResponse('Insufficient stock for one or more items', 409)
    }
    return handleApiError(err, 'Failed to place order', 'Error placing order:')
  }
}
