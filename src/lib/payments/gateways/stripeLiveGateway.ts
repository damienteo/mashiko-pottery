import type {
  PaymentGateway,
  PaymentIntentRequest,
  PaymentIntentResult,
} from '../types'

/**
 * Live Stripe PaymentIntents adapter.
 * Activated when `PAYMENT_MODE=live` and `STRIPE_SECRET_KEY` is configured.
 */
export class StripeLiveGateway implements PaymentGateway {
  private readonly secretKey: string

  constructor(secretKey: string) {
    this.secretKey = secretKey
  }

  async createAndConfirmPayment(
    req: PaymentIntentRequest
  ): Promise<PaymentIntentResult> {
    if (!this.secretKey) {
      throw new Error('STRIPE_SECRET_KEY is required when PAYMENT_MODE=live')
    }

    const stripeMethodType =
      req.method === 'konbini'
        ? 'konbini'
        : req.method === 'paypay'
          ? 'paypay'
          : 'card'

    const body = new URLSearchParams({
      amount: String(Math.round(req.amountYen)),
      currency: req.currency,
      'payment_method_types[]': stripeMethodType,
      receipt_email: req.customerEmail,
      'metadata[orderReference]': req.orderReference,
    })

    if (req.stripePaymentMethodId) {
      body.set('payment_method', req.stripePaymentMethodId)
      body.set('confirm', 'true')
    }

    const res = await fetch('https://api.stripe.com/v1/payment_intents', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.secretKey}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: body.toString(),
    })

    const data = (await res.json()) as {
      id?: string
      status?: string
      client_secret?: string
      error?: { message?: string }
    }

    if (!res.ok || !data.id) {
      throw new Error(data.error?.message ?? 'Stripe PaymentIntent failed')
    }

    const status =
      data.status === 'succeeded'
        ? 'succeeded'
        : data.status === 'requires_action'
          ? 'requires_action'
          : 'pending'

    return {
      provider: 'stripe',
      mode: 'live',
      method: req.method,
      status,
      transactionId: data.id,
      clientSecret: data.client_secret,
    }
  }
}
