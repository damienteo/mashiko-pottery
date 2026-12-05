import type { PaymentMethodId, PaymentMode, ShippingMethodId } from './types'

export const FREE_STANDARD_SHIPPING_THRESHOLD_YEN = 20000
export const GIFT_WRAP_FEE_YEN = 600
export const TOMOBAKO_FEE_YEN = 2800

export interface GiftOptionsInput {
  giftWrap?: boolean
  tomobako?: boolean
  giftMessage?: string
}

export function calculateGiftFee(options?: GiftOptionsInput): number {
  if (!options) return 0
  return (
    (options.giftWrap ? GIFT_WRAP_FEE_YEN : 0) +
    (options.tomobako ? TOMOBAKO_FEE_YEN : 0)
  )
}

export const SHIPPING_RATES_YEN: Record<ShippingMethodId, number> = {
  standard: 1200,
  express: 1800,
}

export type ShippingRegionId = 'domestic' | 'asia' | 'international'

export const SHIPPING_REGION_SURCHARGE_YEN: Record<ShippingRegionId, number> = {
  domestic: 0,
  asia: 1800,
  international: 3200,
}

export function getPaymentMode(): PaymentMode {
  return process.env.PAYMENT_MODE === 'live' ? 'live' : 'demo'
}

export function calculateShippingFee(
  subtotalYen: number,
  method: ShippingMethodId,
  region: ShippingRegionId = 'domestic'
): number {
  const surcharge = SHIPPING_REGION_SURCHARGE_YEN[region] ?? 0
  if (
    region === 'domestic' &&
    method === 'standard' &&
    subtotalYen >= FREE_STANDARD_SHIPPING_THRESHOLD_YEN
  ) {
    return 0
  }
  return SHIPPING_RATES_YEN[method] + surcharge
}

export const SUPPORTED_PAYMENT_METHODS: readonly PaymentMethodId[] = [
  'stripe_card',
  'paypay',
  'apple_pay',
  'konbini',
  'paypal',
  'bank_transfer',
] as const

export const SUPPORTED_SHIPPING_METHODS: readonly ShippingMethodId[] = [
  'standard',
  'express',
] as const
