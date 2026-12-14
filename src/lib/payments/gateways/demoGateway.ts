import crypto from 'node:crypto'
import type {
  KonbiniStoreId,
  PaymentGateway,
  PaymentIntentRequest,
  PaymentIntentResult,
} from '../types'

const KONBINI_LABELS: Record<KonbiniStoreId, string> = {
  seven_eleven: '7-Eleven',
  lawson: 'Lawson',
  familymart: 'FamilyMart',
  ministop: 'Ministop',
}

function shortToken(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(6).toString('hex')}`
}

function numericCode(groups: number[]): string {
  return groups
    .map((len) => {
      const max = 10 ** len
      return String(crypto.randomInt(0, max)).padStart(len, '0')
    })
    .join('-')
}

function maskPhone(phone?: string): string {
  const digits = (phone ?? '').replace(/\D/g, '')
  if (digits.length < 4) return 'PayPay App'
  return `PayPay (•••-${digits.slice(-4)})`
}

export class DemoPaymentGateway implements PaymentGateway {
  async createAndConfirmPayment(
    req: PaymentIntentRequest
  ): Promise<PaymentIntentResult> {
    const details = req.paymentDetails

    switch (req.method) {
      case 'stripe_card': {
        const brand = (details?.cardBrand ?? 'card').toUpperCase()
        const last4 = details?.cardLast4?.slice(-4) || '4242'
        return {
          provider: 'stripe',
          mode: 'demo',
          method: 'stripe_card',
          status: 'succeeded',
          transactionId: shortToken('pi_demo'),
          maskedDetails: `Stripe • ${brand} •••• ${last4}`,
        }
      }

      case 'apple_pay': {
        return {
          provider: 'stripe',
          mode: 'demo',
          method: 'apple_pay',
          status: 'succeeded',
          transactionId: shortToken('pi_demo_ap'),
          maskedDetails: 'Stripe Express • Apple Pay / Google Pay',
        }
      }

      case 'paypay': {
        return {
          provider: 'paypay',
          mode: 'demo',
          method: 'paypay',
          status: 'succeeded',
          transactionId: shortToken('pp_demo'),
          maskedDetails: maskPhone(details?.paypayPhone),
        }
      }

      case 'konbini': {
        const store = details?.konbiniStore ?? 'seven_eleven'
        const storeName = KONBINI_LABELS[store] ?? '7-Eleven'
        const slipCode = numericCode([4, 4, 4])
        return {
          provider: 'konbini',
          mode: 'demo',
          method: 'konbini',
          status: 'pending',
          transactionId: shortToken('kb_demo'),
          maskedDetails: `${storeName} (${slipCode})`,
          instructions: [
            `${storeName} Payment Code: ${slipCode}`,
            `Amount due: ¥${req.amountYen.toLocaleString()} (demo — no payment required)`,
          ],
        }
      }

      case 'paypal': {
        const email = details?.paypalEmail?.trim() || req.customerEmail
        return {
          provider: 'paypal',
          mode: 'demo',
          method: 'paypal',
          status: 'succeeded',
          transactionId: shortToken('pyp_demo'),
          maskedDetails: `PayPal (${email})`,
        }
      }

      case 'bank_transfer': {
        const refCode = req.orderReference
        return {
          provider: 'bank_transfer',
          mode: 'demo',
          method: 'bank_transfer',
          status: 'pending',
          transactionId: shortToken('bt_demo'),
          maskedDetails: `Furikomi • Ref ${refCode}`,
          instructions: [
            `Ashikaga Bank — Mashiko Branch (Demo)`,
            `Account: Ordinary 0000000 • DEMO PROTOTYPE (DO NOT TRANSFER)`,
            `Transfer Reference: ${refCode} (demo — no transfer required)`,
          ],
        }
      }
    }
  }
}
