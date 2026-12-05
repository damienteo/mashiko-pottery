'use client'

import { SUPPORTED_CURRENCIES, type CurrencyCode } from '@/lib/currency'
import { useCurrency } from './CurrencyProvider'

export default function CurrencySelector({
  className = '',
}: {
  className?: string
}) {
  const { currency, setCurrency } = useCurrency()

  return (
    <select
      aria-label="Select display currency"
      value={currency}
      onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
      className={`border border-stone-200 dark:border-stone-700 rounded-md px-2 py-1 text-sm bg-white dark:bg-[#1f1c19] text-stone-800 dark:text-stone-200 focus:outline-none focus:ring-2 focus:ring-stone-900 dark:focus:ring-stone-300 ${className}`}
    >
      {SUPPORTED_CURRENCIES.map((code) => (
        <option key={code} value={code}>
          {code}
        </option>
      ))}
    </select>
  )
}
