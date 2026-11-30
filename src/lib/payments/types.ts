export type PaymentMode = 'demo' | 'live'

export type PaymentMethodId =
  | 'stripe_card'
  | 'paypay'
  | 'apple_pay'
  | 'konbini'
  | 'paypal'
  | 'bank_transfer'

export type ShippingMethodId = 'standard' | 'express'

export type KonbiniStoreId =
  'seven_eleven' | 'lawson' | 'familymart' | 'ministop'

export interface ShippingAddress {
  fullName: string
  phone: string
  postalCode: string
  prefecture: string
  city: string
  street: string
  notes?: string
}

export interface PaymentDetailsInput {
  cardBrand?: 'visa' | 'mastercard' | 'amex' | 'jcb' | 'card'
  cardLast4?: string
  cardExpiry?: string
  cardholderName?: string
  paypayPhone?: string
  konbiniStore?: KonbiniStoreId
  paypalEmail?: string
}

export interface PaymentIntentRequest {
  orderReference: string
  amountYen: number
  currency: 'jpy'
  method: PaymentMethodId
  customerEmail: string
  shippingAddress: ShippingAddress
  paymentDetails?: PaymentDetailsInput
  stripePaymentMethodId?: string
}

export interface PaymentIntentResult {
  provider: 'stripe' | 'paypay' | 'paypal' | 'konbini' | 'bank_transfer'
  mode: PaymentMode
  method: PaymentMethodId
  status: 'succeeded' | 'requires_action' | 'pending'
  transactionId: string
  maskedDetails?: string
  instructions?: string[]
  clientSecret?: string
}

export interface PaymentGateway {
  createAndConfirmPayment(
    req: PaymentIntentRequest
  ): Promise<PaymentIntentResult>
}
