import type { PaymentMethodId, PaymentMode, ShippingMethodId } from './types'

export const FREE_STANDARD_SHIPPING_THRESHOLD_YEN = 20000

export const SHIPPING_RATES_YEN: Record<ShippingMethodId, number> = {
  standard: 1200,
  express: 1800,
}

export function getPaymentMode(): PaymentMode {
  return process.env.PAYMENT_MODE === 'live' ? 'live' : 'demo'
}

export function calculateShippingFee(
  subtotalYen: number,
  method: ShippingMethodId
): number {
  if (
    method === 'standard' &&
    subtotalYen >= FREE_STANDARD_SHIPPING_THRESHOLD_YEN
  ) {
    return 0
  }
  return SHIPPING_RATES_YEN[method]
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
