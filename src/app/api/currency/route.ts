import { NextResponse } from 'next/server'
import { unstable_cache } from 'next/cache'
import { APPROX_RATES_FROM_JPY, type CurrencyCode } from '@/lib/currency'

const getCachedJpyRates = unstable_cache(
  async (): Promise<Record<CurrencyCode, number>> => {
    try {
      const res = await fetch('https://open.er-api.com/v6/latest/JPY', {
        next: { revalidate: 86400 },
      })
      if (!res.ok) return APPROX_RATES_FROM_JPY
      const data = (await res.json()) as {
        rates?: Partial<Record<CurrencyCode, number>>
      }
      const r = data.rates ?? {}
      return {
        JPY: 1,
        USD:
          typeof r.USD === 'number' && r.USD > 0
            ? r.USD
            : APPROX_RATES_FROM_JPY.USD,
        EUR:
          typeof r.EUR === 'number' && r.EUR > 0
            ? r.EUR
            : APPROX_RATES_FROM_JPY.EUR,
        CNY:
          typeof r.CNY === 'number' && r.CNY > 0
            ? r.CNY
            : APPROX_RATES_FROM_JPY.CNY,
      }
    } catch {
      return APPROX_RATES_FROM_JPY
    }
  },
  ['fx-rates-jpy'],
  { revalidate: 86400 }
)

export async function GET() {
  const rates = await getCachedJpyRates()
  return NextResponse.json(
    { rates },
    {
      headers: {
        'Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=86400',
      },
    }
  )
}
