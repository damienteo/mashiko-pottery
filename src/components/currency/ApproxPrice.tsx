'use client'

import { formatApproxCurrency } from '@/lib/currency'
import { useCurrency } from './CurrencyProvider'

export default function ApproxPrice({
  amountYen,
  locale = 'en',
  className = 'text-xs text-stone-500 dark:text-stone-400 tabular-nums',
}: {
  amountYen: number
  locale?: string
  className?: string
}) {
  const { currency, rates } = useCurrency()
  const formatted = formatApproxCurrency(amountYen, currency, locale, rates)
  if (!formatted) return null

  return <span className={className}>({formatted})</span>
}
