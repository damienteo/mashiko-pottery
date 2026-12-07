import { prisma } from '@/lib/prisma'
import { asLocalized, localizedText } from '@/lib/catalog/serialize'
import {
  calculateGiftFee,
  calculateShippingFee,
  type GiftOptionsInput,
} from '@/lib/payments/config'
import type { ShippingMethodId } from '@/lib/payments/types'
import { computePromoDiscount, isPromoValidNow } from '@/lib/orders/promo'
import type { CheckoutItemInput } from '@/lib/orders/checkoutValidation'
import type { Locale } from '@/types/i18n'

export class OrderQuoteError extends Error {
  readonly status: number

  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

export interface VerifiedOrderItem {
  productId: number
  title: string
  unitPrice: number
  quantity: number
}

export interface ServerOrderQuote {
  verifiedItems: VerifiedOrderItem[]
  subtotal: number
  discountAmount: number
  appliedPromo: { id: number; code: string; usageLimit: number | null } | null
  shippingFee: number
  giftFee: number
  totalAmount: number
}

export async function computeServerOrderQuote(params: {
  items: CheckoutItemInput[]
  shippingMethod: ShippingMethodId
  promoCode?: string
  giftOptions?: GiftOptionsInput
  locale: Locale
}): Promise<ServerOrderQuote> {
  const productIds = [...new Set(params.items.map((item) => item.id))]

  const products = await prisma.product.findMany({
    where: { id: { in: productIds }, isDraft: false },
    select: { id: true, title: true, price: true, stock: true },
  })
  const productMap = new Map(products.map((p) => [p.id, p]))

  const verifiedItems: VerifiedOrderItem[] = []
  for (const item of params.items) {
    const product = productMap.get(item.id)
    if (!product || typeof product.price !== 'number') {
      throw new OrderQuoteError(`Product ${item.id} not found`, 404)
    }
    if (typeof product.stock === 'number' && product.stock < item.quantity) {
      throw new OrderQuoteError(
        `Insufficient stock for product ${item.id}`,
        409
      )
    }
    verifiedItems.push({
      productId: product.id,
      title:
        localizedText(asLocalized(product.title), params.locale) ||
        `Product #${product.id}`,
      unitPrice: product.price,
      quantity: item.quantity,
    })
  }

  const subtotal = verifiedItems.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0
  )

  let appliedPromo: ServerOrderQuote['appliedPromo'] = null
  let discountAmount = 0
  if (params.promoCode) {
    const promo = await prisma.promoCode.findUnique({
      where: { code: params.promoCode },
    })
    if (!isPromoValidNow(promo)) {
      throw new OrderQuoteError('Invalid or expired promo code', 400)
    }
    discountAmount = computePromoDiscount(promo, subtotal)
    appliedPromo = {
      id: promo.id,
      code: promo.code,
      usageLimit: promo.usageLimit,
    }
  }

  const shippingFee = calculateShippingFee(subtotal, params.shippingMethod)
  const giftFee = calculateGiftFee(params.giftOptions)
  const totalAmount = Math.max(
    0,
    subtotal - discountAmount + shippingFee + giftFee
  )

  return {
    verifiedItems,
    subtotal,
    discountAmount,
    appliedPromo,
    shippingFee,
    giftFee,
    totalAmount,
  }
}
