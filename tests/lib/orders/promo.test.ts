import {
  computePromoDiscount,
  isPromoValidNow,
  type PromoRecord,
} from '@/lib/orders/promo'

function makePromo(overrides: Partial<PromoRecord> = {}): PromoRecord {
  return {
    id: 1,
    code: 'MASHIKO10',
    discount: 10,
    isPercent: true,
    usageLimit: 100,
    usedCount: 0,
    startsAt: null,
    expiresAt: null,
    active: true,
    isDraft: false,
    ...overrides,
  }
}

describe('promo helpers', () => {
  it('validates active, non-expired, within-limit promos', () => {
    const now = new Date('2026-12-05T00:00:00Z')
    expect(isPromoValidNow(makePromo(), now)).toBe(true)
    expect(isPromoValidNow(makePromo({ active: false }), now)).toBe(false)
    expect(isPromoValidNow(makePromo({ isDraft: true }), now)).toBe(false)
    expect(
      isPromoValidNow(
        makePromo({ startsAt: new Date('2026-12-06T00:00:00Z') }),
        now
      )
    ).toBe(false)
    expect(
      isPromoValidNow(
        makePromo({ expiresAt: new Date('2026-12-04T00:00:00Z') }),
        now
      )
    ).toBe(false)
    expect(
      isPromoValidNow(makePromo({ usageLimit: 5, usedCount: 5 }), now)
    ).toBe(false)
  })

  it('computes percentage and fixed discounts capped at subtotal', () => {
    expect(computePromoDiscount({ discount: 15, isPercent: true }, 10000)).toBe(
      1500
    )
    expect(
      computePromoDiscount({ discount: 2500, isPercent: false }, 10000)
    ).toBe(2500)
    expect(
      computePromoDiscount({ discount: 5000, isPercent: false }, 3000)
    ).toBe(3000)
  })
})
