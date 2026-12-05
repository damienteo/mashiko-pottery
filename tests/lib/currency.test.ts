import { formatApproxCurrency, isSupportedCurrency } from '@/lib/currency'

describe('currency helpers', () => {
  it('validates supported currency codes', () => {
    expect(isSupportedCurrency('JPY')).toBe(true)
    expect(isSupportedCurrency('USD')).toBe(true)
    expect(isSupportedCurrency('EUR')).toBe(true)
    expect(isSupportedCurrency('CNY')).toBe(true)
    expect(isSupportedCurrency('GBP')).toBe(false)
    expect(isSupportedCurrency(null)).toBe(false)
  })

  it('returns null for JPY and formatted approximate strings for other currencies', () => {
    expect(formatApproxCurrency(10000, 'JPY', 'en')).toBeNull()
    expect(formatApproxCurrency(10000, 'USD', 'en')).toBe('≈ $66')
    expect(formatApproxCurrency(10000, 'EUR', 'en')).toBe('≈ €61')
    expect(formatApproxCurrency(10000, 'CNY', 'en')).toMatch(/480/)
  })
})
