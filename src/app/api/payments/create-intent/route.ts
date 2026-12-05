import { NextRequest, NextResponse } from 'next/server'
import { requireAuthUser } from '@/lib/auth/apiAuth'
import { handleApiError, parseJsonBody } from '@/lib/api/apiRoute'
import { jsonErrorResponse } from '@/lib/errors/jsonErrorResponse'
import { parseCartLocale } from '@/lib/cart/cartValidation'
import {
  SUPPORTED_SHIPPING_METHODS,
  getPaymentMode,
  type GiftOptionsInput,
} from '@/lib/payments/config'
import { StripeLiveGateway } from '@/lib/payments/gateways/stripeLiveGateway'
import type { ShippingMethodId } from '@/lib/payments/types'
import {
  computeServerOrderQuote,
  OrderQuoteError,
} from '@/lib/orders/orderPricing'
import type { CheckoutItemInput } from '@/lib/orders/checkoutValidation'

interface CreateIntentBody {
  items?: unknown
  shippingMethod?: unknown
  promoCode?: unknown
  giftOptions?: unknown
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuthUser()
    const body = await parseJsonBody<CreateIntentBody>(req)
    const locale = parseCartLocale(req.nextUrl.searchParams.get('locale'))

    if (!Array.isArray(body.items) || body.items.length === 0) {
      return jsonErrorResponse('Cart items are required', 400)
    }

    const qtyMap = new Map<number, number>()
    for (const row of body.items) {
      if (!row || typeof row !== 'object') {
        return jsonErrorResponse('Invalid item payload', 400)
      }
      const r = row as Record<string, unknown>
      const id = Number(r.id)
      const quantity = Number(r.quantity)
      if (
        !Number.isInteger(id) ||
        id <= 0 ||
        !Number.isInteger(quantity) ||
        quantity <= 0
      ) {
        return jsonErrorResponse('Invalid item quantity', 400)
      }
      qtyMap.set(id, (qtyMap.get(id) ?? 0) + quantity)
    }
    const items: CheckoutItemInput[] = Array.from(
      qtyMap.entries(),
      ([id, quantity]) => ({ id, quantity })
    )

    const shippingMethod = SUPPORTED_SHIPPING_METHODS.includes(
      body.shippingMethod as ShippingMethodId
    )
      ? (body.shippingMethod as ShippingMethodId)
      : 'standard'

    const promoCode =
      typeof body.promoCode === 'string'
        ? body.promoCode.trim().slice(0, 64).toUpperCase() || undefined
        : undefined

    let giftOptions: GiftOptionsInput | undefined
    if (body.giftOptions && typeof body.giftOptions === 'object') {
      const go = body.giftOptions as Record<string, unknown>
      giftOptions = {
        giftWrap: Boolean(go.giftWrap),
        tomobako: Boolean(go.tomobako),
      }
    }

    const quote = await computeServerOrderQuote({
      items,
      shippingMethod,
      promoCode,
      giftOptions,
      locale,
    })

    if (
      getPaymentMode() !== 'live' ||
      !process.env.STRIPE_SECRET_KEY ||
      quote.totalAmount <= 0
    ) {
      return NextResponse.json(
        {
          mode: 'demo',
          clientSecret: null,
          amountYen: quote.totalAmount,
        },
        { status: 200 }
      )
    }

    const stripe = new StripeLiveGateway(process.env.STRIPE_SECRET_KEY)
    const intent = await stripe.createElementPaymentIntent({
      amountYen: quote.totalAmount,
      customerEmail: user.email ?? '',
    })

    return NextResponse.json(
      {
        mode: 'live',
        clientSecret: intent.clientSecret,
        paymentIntentId: intent.paymentIntentId,
        amountYen: quote.totalAmount,
      },
      { status: 200 }
    )
  } catch (err) {
    if (err instanceof OrderQuoteError) {
      return jsonErrorResponse(err.message, err.status)
    }
    return handleApiError(
      err,
      'Failed to initialize payment',
      'Error creating payment intent:'
    )
  }
}
