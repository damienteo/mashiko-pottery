'use client'

import { useTranslations } from 'next-intl'
import { SUPPORTED_CURRENCIES, type CurrencyCode } from '@/lib/currency'
import { logSelectCurrency } from '@/lib/analytics'
import { useCurrency } from './CurrencyProvider'

export default function CurrencySelector({
  className = '',
}: {
  className?: string
}) {
  const { currency, setCurrency } = useCurrency()
  const t = useTranslations('common')

  return (
    <select
      aria-label={t('selectCurrency')}
      value={currency}
      onChange={(e) => {
        const next = e.target.value as CurrencyCode
        setCurrency(next)
        logSelectCurrency(next)
      }}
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
