import {
  formatOrderNumber,
  formatShippingAddress,
  parseCheckoutBody,
} from '@/lib/orders/checkoutValidation'

describe('checkoutValidation', () => {
  const validPayload = {
    items: [{ id: 1, quantity: 2 }],
    shippingAddress: {
      fullName: 'Aiko Tanaka',
      phone: '09012345678',
      postalCode: '1500001',
      prefecture: 'Tokyo',
      city: 'Shibuya-ku',
      street: 'Jingumae 1-2-3',
    },
    shippingMethod: 'standard',
    paymentMethod: 'stripe_card',
    paymentDetails: {
      cardBrand: 'visa',
      cardLast4: '4242',
      cardExpiry: '12/28',
      cardholderName: 'AIKO TANAKA',
    },
  }

  it('parses a valid checkout payload', () => {
    const parsed = parseCheckoutBody(validPayload)
    expect(parsed).not.toBeNull()
    expect(parsed?.items).toEqual([{ id: 1, quantity: 2 }])
    expect(parsed?.paymentMethod).toBe('stripe_card')
    expect(parsed?.paymentDetails?.cardLast4).toBe('4242')
  })

  it('accepts valid stripePaymentIntentId and ignores malformed values', () => {
    const validPi = parseCheckoutBody({
      ...validPayload,
      stripePaymentIntentId: 'pi_3abc123XYZ',
    })
    expect(validPi?.stripePaymentIntentId).toBe('pi_3abc123XYZ')

    const invalidPi = parseCheckoutBody({
      ...validPayload,
      stripePaymentIntentId: 'invalid_id',
    })
    expect(invalidPi?.stripePaymentIntentId).toBeUndefined()
  })

  it('rejects empty items or missing shipping fields', () => {
    expect(parseCheckoutBody({ ...validPayload, items: [] })).toBeNull()
    expect(
      parseCheckoutBody({
        ...validPayload,
        shippingAddress: { ...validPayload.shippingAddress, postalCode: '  ' },
      })
    ).toBeNull()
  })

  it('rejects unsupported payment or shipping methods', () => {
    expect(
      parseCheckoutBody({ ...validPayload, paymentMethod: 'bitcoin' })
    ).toBeNull()
    expect(
      parseCheckoutBody({ ...validPayload, shippingMethod: 'drone' })
    ).toBeNull()
  })

  it('merges duplicate product IDs to prevent stock-check bypass', () => {
    const parsed = parseCheckoutBody({
      ...validPayload,
      items: [
        { id: 7, quantity: 1 },
        { id: 7, quantity: 2 },
      ],
    })
    expect(parsed?.items).toEqual([{ id: 7, quantity: 3 }])
  })

  it('formats shipping address and order number consistently', () => {
    expect(formatOrderNumber(42)).toBe('MSH-000042')
    expect(formatShippingAddress(validPayload.shippingAddress)).toContain(
      '〒1500001'
    )
  })
})
