import {
  SUPPORTED_PAYMENT_METHODS,
  SUPPORTED_SHIPPING_METHODS,
  type GiftOptionsInput,
} from '@/lib/payments/config'
import type {
  KonbiniStoreId,
  PaymentDetailsInput,
  PaymentMethodId,
  ShippingAddress,
  ShippingMethodId,
} from '@/lib/payments/types'

export interface CheckoutItemInput {
  id: number
  quantity: number
}

export interface ParsedCheckoutBody {
  items: CheckoutItemInput[]
  shippingAddress: ShippingAddress
  shippingMethod: ShippingMethodId
  paymentMethod: PaymentMethodId
  paymentDetails?: PaymentDetailsInput
  stripePaymentMethodId?: string
  stripePaymentIntentId?: string
  promoCode?: string
  giftOptions?: GiftOptionsInput
}

const KONBINI_STORES: readonly KonbiniStoreId[] = [
  'seven_eleven',
  'lawson',
  'familymart',
  'ministop',
]

const CARD_BRANDS = ['visa', 'mastercard', 'amex', 'jcb', 'card'] as const

function asTrimmedString(val: unknown, maxLen = 200): string {
  if (typeof val !== 'string') return ''
  return val.trim().slice(0, maxLen)
}

export function formatShippingAddress(
  addr: ShippingAddress,
  giftOptions?: GiftOptionsInput
): string {
  const parts = [
    addr.fullName,
    `〒${addr.postalCode}`,
    `${addr.prefecture} ${addr.city} ${addr.street}`.trim(),
    `Tel: ${addr.phone}`,
  ]
  if (addr.notes) parts.push(`Note: ${addr.notes}`)
  if (giftOptions?.giftWrap) parts.push('Gift Wrap (Noshi)')
  if (giftOptions?.tomobako) parts.push('Tomobako Wood Box')
  if (giftOptions?.giftMessage)
    parts.push(`Gift Msg: ${giftOptions.giftMessage}`)
  return parts.join(' | ')
}

export function formatOrderNumber(orderId: number): string {
  return `MSH-${String(orderId).padStart(6, '0')}`
}

export function parseCheckoutBody(body: unknown): ParsedCheckoutBody | null {
  if (!body || typeof body !== 'object') return null
  const raw = body as Record<string, unknown>

  if (!Array.isArray(raw.items) || raw.items.length === 0) return null
  const itemQtyById = new Map<number, number>()
  for (const entry of raw.items) {
    if (!entry || typeof entry !== 'object') return null
    const row = entry as Record<string, unknown>
    const id = Number(row.id)
    const quantity = Number(row.quantity)
    if (
      !Number.isInteger(id) ||
      id <= 0 ||
      !Number.isInteger(quantity) ||
      quantity <= 0
    ) {
      return null
    }
    itemQtyById.set(id, (itemQtyById.get(id) ?? 0) + quantity)
  }
  const items: CheckoutItemInput[] = Array.from(
    itemQtyById.entries(),
    ([id, quantity]) => ({ id, quantity })
  )

  const addrRaw = raw.shippingAddress
  if (!addrRaw || typeof addrRaw !== 'object') return null
  const a = addrRaw as Record<string, unknown>
  const shippingAddress: ShippingAddress = {
    fullName: asTrimmedString(a.fullName, 120),
    phone: asTrimmedString(a.phone, 40),
    postalCode: asTrimmedString(a.postalCode, 20),
    prefecture: asTrimmedString(a.prefecture, 60),
    city: asTrimmedString(a.city, 100),
    street: asTrimmedString(a.street, 200),
    notes: asTrimmedString(a.notes, 300) || undefined,
  }
  if (
    !shippingAddress.fullName ||
    !shippingAddress.phone ||
    !shippingAddress.postalCode ||
    !shippingAddress.prefecture ||
    !shippingAddress.city ||
    !shippingAddress.street
  ) {
    return null
  }

  const shippingMethod = raw.shippingMethod as ShippingMethodId
  if (!SUPPORTED_SHIPPING_METHODS.includes(shippingMethod)) {
    return null
  }

  const paymentMethod = raw.paymentMethod as PaymentMethodId
  if (!SUPPORTED_PAYMENT_METHODS.includes(paymentMethod)) {
    return null
  }

  let paymentDetails: PaymentDetailsInput | undefined
  if (raw.paymentDetails && typeof raw.paymentDetails === 'object') {
    const pd = raw.paymentDetails as Record<string, unknown>
    const brandRaw = asTrimmedString(pd.cardBrand, 20)
    const konbiniRaw = asTrimmedString(pd.konbiniStore, 30)
    paymentDetails = {
      cardBrand: CARD_BRANDS.includes(brandRaw as (typeof CARD_BRANDS)[number])
        ? (brandRaw as PaymentDetailsInput['cardBrand'])
        : undefined,
      cardLast4:
        asTrimmedString(pd.cardLast4, 4).replace(/\D/g, '') || undefined,
      cardExpiry: asTrimmedString(pd.cardExpiry, 7) || undefined,
      cardholderName: asTrimmedString(pd.cardholderName, 100) || undefined,
      paypayPhone: asTrimmedString(pd.paypayPhone, 30) || undefined,
      konbiniStore: KONBINI_STORES.includes(konbiniRaw as KonbiniStoreId)
        ? (konbiniRaw as KonbiniStoreId)
        : undefined,
      paypalEmail: asTrimmedString(pd.paypalEmail, 120) || undefined,
    }
  }

  const stripePaymentMethodId =
    asTrimmedString(raw.stripePaymentMethodId, 100) || undefined
  const stripePaymentIntentIdRaw = asTrimmedString(
    raw.stripePaymentIntentId,
    100
  )
  const stripePaymentIntentId = /^pi_[A-Za-z0-9_]+$/.test(
    stripePaymentIntentIdRaw
  )
    ? stripePaymentIntentIdRaw
    : undefined
  const promoCode =
    asTrimmedString(raw.promoCode, 64).toUpperCase() || undefined

  let giftOptions: GiftOptionsInput | undefined
  if (raw.giftOptions && typeof raw.giftOptions === 'object') {
    const go = raw.giftOptions as Record<string, unknown>
    const giftWrap = Boolean(go.giftWrap)
    const tomobako = Boolean(go.tomobako)
    const giftMessage = asTrimmedString(go.giftMessage, 200) || undefined
    if (giftWrap || tomobako || giftMessage) {
      giftOptions = { giftWrap, tomobako, giftMessage }
    }
  }

  return {
    items,
    shippingAddress,
    shippingMethod,
    paymentMethod,
    paymentDetails,
    stripePaymentMethodId,
    stripePaymentIntentId,
    promoCode,
    giftOptions,
  }
}
