'use client'

import { useEffect, useState } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import Button from '@/components/ui/Button'
import StatusBadge from '@/components/ui/StatusBadge'
import { formatYen } from '@/utils/format'

interface SellerPayoutRow {
  id: number
  month: string
  status: string
  grossAmount: number
  commissionRate: number
  commissionAmt: number
  netAmount: number
  paidAt: string | null
  createdAt: string
}

export default function SellerPayoutsClient() {
  const t = useTranslations('seller.payouts')
  const locale = useLocale()

  const [payouts, setPayouts] = useState<SellerPayoutRow[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadPayouts = async () => {
    setIsLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/seller/payouts', { cache: 'no-store' })
      if (!res.ok) throw new Error('Failed to load payouts')
      const data = (await res.json()) as SellerPayoutRow[]
      setPayouts(Array.isArray(data) ? data : [])
    } catch {
      setError(t('error'))
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    void loadPayouts()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (isLoading) {
    return (
      <div className="p-8 text-center text-stone-600 dark:text-stone-400">
        {t('loading')}
      </div>
    )
  }

  if (error) {
    return (
      <div className="p-8 text-center space-y-4">
        <p className="text-red-600 dark:text-red-400">{error}</p>
        <Button onClick={() => void loadPayouts()}>{t('retry')}</Button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-serif font-semibold text-stone-900 dark:text-stone-100">
        {t('title')}
      </h1>

      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-stone-200 dark:divide-stone-800 text-sm">
          <thead className="bg-stone-50 dark:bg-[#191614]">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium text-stone-500 dark:text-stone-400 uppercase">
                {t('table.id')}
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-stone-500 dark:text-stone-400 uppercase">
                {t('table.amount')}
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-stone-500 dark:text-stone-400 uppercase">
                {t('table.commissionRate')}
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-stone-500 dark:text-stone-400 uppercase">
                {t('table.commissionAmount')}
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-stone-500 dark:text-stone-400 uppercase">
                {t('table.netAmount')}
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-stone-500 dark:text-stone-400 uppercase">
                {t('table.status')}
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-stone-500 dark:text-stone-400 uppercase">
                {t('table.createdAt')}
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-stone-500 dark:text-stone-400 uppercase">
                {t('table.paidAt')}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-200 dark:divide-stone-800">
            {payouts.map((payout) => (
              <tr key={payout.id}>
                <td className="px-4 py-3 whitespace-nowrap font-mono text-stone-900 dark:text-stone-100">
                  #{payout.id} ({payout.month})
                </td>
                <td className="px-4 py-3 whitespace-nowrap tabular-nums text-stone-700 dark:text-stone-300">
                  {formatYen(payout.grossAmount)}
                </td>
                <td className="px-4 py-3 whitespace-nowrap tabular-nums text-stone-600 dark:text-stone-400">
                  {(payout.commissionRate * 100).toFixed(0)}%
                </td>
                <td className="px-4 py-3 whitespace-nowrap tabular-nums text-stone-600 dark:text-stone-400">
                  {formatYen(payout.commissionAmt)}
                </td>
                <td className="px-4 py-3 whitespace-nowrap tabular-nums font-medium text-stone-900 dark:text-stone-100">
                  {formatYen(payout.netAmount)}
                </td>
                <td className="px-4 py-3 whitespace-nowrap">
                  <StatusBadge status={payout.status} type="payout" />
                </td>
                <td className="px-4 py-3 whitespace-nowrap text-stone-600 dark:text-stone-400">
                  {new Date(payout.createdAt).toLocaleDateString(locale)}
                </td>
                <td className="px-4 py-3 whitespace-nowrap text-stone-600 dark:text-stone-400">
                  {payout.paidAt
                    ? new Date(payout.paidAt).toLocaleDateString(locale)
                    : '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
