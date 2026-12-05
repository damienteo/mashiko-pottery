import {
  calculateGiftFee,
  GIFT_WRAP_FEE_YEN,
  TOMOBAKO_FEE_YEN,
} from '@/lib/payments/config'
import { formatShippingAddress } from '@/lib/orders/checkoutValidation'

describe('gift options & packaging', () => {
  it('computes gift wrap and tomobako fees', () => {
    expect(calculateGiftFee()).toBe(0)
    expect(calculateGiftFee({ giftWrap: true })).toBe(GIFT_WRAP_FEE_YEN)
    expect(calculateGiftFee({ tomobako: true })).toBe(TOMOBAKO_FEE_YEN)
    expect(calculateGiftFee({ giftWrap: true, tomobako: true })).toBe(
      GIFT_WRAP_FEE_YEN + TOMOBAKO_FEE_YEN
    )
  })

  it('appends gift options to formatted shipping address', () => {
    const out = formatShippingAddress(
      {
        fullName: 'Aiko Tanaka',
        phone: '090-1234-5678',
        postalCode: '321-4217',
        prefecture: 'Tochigi',
        city: 'Mashiko',
        street: '1-2-3',
      },
      { giftWrap: true, tomobako: true, giftMessage: 'Happy Anniversary' }
    )
    expect(out).toContain('Gift Wrap (Noshi)')
    expect(out).toContain('Tomobako Wood Box')
    expect(out).toContain('Gift Msg: Happy Anniversary')
  })
})
