import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireSellerPotter } from '@/lib/auth/apiAuth'
import { handleApiError } from '@/lib/api/apiRoute'
import { asLocalized, localizedText } from '@/lib/catalog/serialize'
import { parseCartLocale } from '@/lib/cart/cartValidation'
import { formatOrderNumber } from '@/lib/orders/checkoutValidation'

export async function GET(req: NextRequest) {
  try {
    const { potter } = await requireSellerPotter()
    const locale = parseCartLocale(req.nextUrl.searchParams.get('locale'))

    const orders = await prisma.order.findMany({
      where: {
        items: {
          some: { product: { potterId: potter.id } },
        },
      },
      include: {
        items: {
          where: { product: { potterId: potter.id } },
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
      'Failed to fetch seller orders',
      'Error fetching seller orders:'
    )
  }
}
