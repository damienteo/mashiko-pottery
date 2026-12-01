import { calculateShippingFee, getPaymentGateway } from '@/lib/payments'
import { DemoPaymentGateway } from '@/lib/payments/gateways/demoGateway'
import { StripeLiveGateway } from '@/lib/payments/gateways/stripeLiveGateway'

describe('paymentGateway', () => {
  const originalMode = process.env.PAYMENT_MODE
  const originalKey = process.env.STRIPE_SECRET_KEY

  afterEach(() => {
    process.env.PAYMENT_MODE = originalMode
    process.env.STRIPE_SECRET_KEY = originalKey
  })

  it('selects DemoPaymentGateway by default and StripeLiveGateway when PAYMENT_MODE=live', () => {
    delete process.env.PAYMENT_MODE
    expect(getPaymentGateway()).toBeInstanceOf(DemoPaymentGateway)

    process.env.PAYMENT_MODE = 'live'
    process.env.STRIPE_SECRET_KEY = 'sk_test_dummy'
    expect(getPaymentGateway()).toBeInstanceOf(StripeLiveGateway)
  })

  it('calculates free standard shipping at or above ¥20,000', () => {
    expect(calculateShippingFee(19999, 'standard')).toBe(1200)
    expect(calculateShippingFee(20000, 'standard')).toBe(0)
    expect(calculateShippingFee(25000, 'express')).toBe(1800)
  })

  it('returns realistic demo results for stripe_card, paypay, and konbini', async () => {
    const gw = new DemoPaymentGateway()
    const base = {
      orderReference: 'TMP-1',
      amountYen: 8800,
      currency: 'jpy' as const,
      customerEmail: 'dev-buyer@mashiko-pottery.com',
      shippingAddress: {
        fullName: 'Aiko Tanaka',
        phone: '09012345678',
        postalCode: '1500001',
        prefecture: 'Tokyo',
        city: 'Shibuya-ku',
        street: 'Jingumae 1-2-3',
      },
    }

    const card = await gw.createAndConfirmPayment({
      ...base,
      method: 'stripe_card',
      paymentDetails: { cardBrand: 'visa', cardLast4: '4242' },
    })
    expect(card.status).toBe('succeeded')
    expect(card.transactionId).toMatch(/^pi_demo_/)

    const paypay = await gw.createAndConfirmPayment({
      ...base,
      method: 'paypay',
      paymentDetails: { paypayPhone: '09012345678' },
    })
    expect(paypay.status).toBe('succeeded')
    expect(paypay.transactionId).toMatch(/^pp_demo_/)

    const konbini = await gw.createAndConfirmPayment({
      ...base,
      method: 'konbini',
      paymentDetails: { konbiniStore: 'seven_eleven' },
    })
    expect(konbini.status).toBe('pending')
    expect(konbini.instructions?.length).toBeGreaterThan(0)
  })
})
