export const SUPPORTED_CURRENCIES = ['JPY', 'USD', 'EUR', 'CNY'] as const
export type CurrencyCode = (typeof SUPPORTED_CURRENCIES)[number]

export const DEFAULT_CURRENCY: CurrencyCode = 'JPY'

/** Approximate reference rates relative to 1 JPY (orders always settle in JPY). */
export const APPROX_RATES_FROM_JPY: Record<CurrencyCode, number> = {
  JPY: 1,
  USD: 0.0066,
  EUR: 0.0061,
  CNY: 0.048,
}

export function isSupportedCurrency(value: unknown): value is CurrencyCode {
  return (
    typeof value === 'string' &&
    SUPPORTED_CURRENCIES.includes(value as CurrencyCode)
  )
}

export function formatApproxCurrency(
  amountYen: number,
  currency: CurrencyCode,
  locale = 'en',
  rates: Record<CurrencyCode, number> = APPROX_RATES_FROM_JPY
): string | null {
  if (currency === 'JPY' || !Number.isFinite(amountYen)) return null
  const rate = rates[currency] ?? APPROX_RATES_FROM_JPY[currency]
  const converted = Math.round(amountYen * rate)
  const intlLocale =
    locale === 'ja' ? 'ja-JP' : locale === 'zh' ? 'zh-CN' : 'en-US'
  return `≈ ${new Intl.NumberFormat(intlLocale, {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(converted)}`
}
