'use client'

import { useEffect, useState } from 'react'
import { useTranslations } from 'next-intl'
import { PayoutStatus } from '@/generated/prisma/enums'
import Button from '@/components/ui/Button'
import StatusBadge from '@/components/ui/StatusBadge'
import { useToast } from '@/components/ui/Toast'
import { formatYen } from '@/utils/format'

interface AdminPayoutRow {
  id: number
  potterId: number
  potterName: string
  month: string
  status: PayoutStatus
  grossAmount: number
  commissionRate: number
  netAmount: number
  paidAt: string | null
}

const PAYOUT_ENUM_OPTIONS = Object.values(PayoutStatus)

export default function AdminPayoutsClient() {
  const t = useTranslations('admin.pages.payouts')
  const { success, error: toastError } = useToast()

  const [payouts, setPayouts] = useState<AdminPayoutRow[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [editStatus, setEditStatus] = useState<PayoutStatus>(
    PayoutStatus.QUEUED
  )
  const [isSaving, setIsSaving] = useState(false)

  const loadPayouts = async () => {
    setIsLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/admin/payouts', { cache: 'no-store' })
      if (!res.ok) throw new Error('Failed to load payouts')
      const data = (await res.json()) as AdminPayoutRow[]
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

  const handleSave = async (id: number) => {
    if (isSaving) return
    setIsSaving(true)
    try {
      const res = await fetch('/api/admin/payouts', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status: editStatus }),
      })
      if (!res.ok) throw new Error('Failed to update payout')
      const updated = (await res.json()) as {
        id: number
        status: PayoutStatus
        paidAt: string | null
      }
      setPayouts((prev) =>
        prev.map((row) =>
          row.id === id
            ? { ...row, status: updated.status, paidAt: updated.paidAt }
            : row
        )
      )
      setEditingId(null)
      success(`${t('actions.save')} (${updated.status})`)
    } catch {
      toastError(t('error'))
    } finally {
      setIsSaving(false)
    }
  }

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto p-6 text-stone-600 dark:text-stone-400">
        {t('loading')}
      </div>
    )
  }

  if (error) {
    return (
      <div className="max-w-7xl mx-auto p-8 text-center space-y-4">
        <p className="text-red-600 dark:text-red-400">{error}</p>
        <Button onClick={() => void loadPayouts()}>{t('retry')}</Button>
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#201d1a] shadow-xs p-5 sm:p-8 space-y-6">
      <div>
        <h1 className="text-2xl font-serif font-semibold text-stone-900 dark:text-stone-100">
          {t('title')}
        </h1>
        <p className="text-sm text-stone-600 dark:text-stone-400 mt-1">
          {t('description')}
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-stone-200 dark:divide-stone-800 text-sm">
          <thead className="bg-stone-50 dark:bg-[#191614]">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium text-stone-500 dark:text-stone-400 uppercase">
                {t('table.potterId')}
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-stone-500 dark:text-stone-400 uppercase">
                {t('table.month')}
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-stone-500 dark:text-stone-400 uppercase">
                {t('table.amount')}
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-stone-500 dark:text-stone-400 uppercase">
                {t('table.commissionRate')}
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-stone-500 dark:text-stone-400 uppercase">
                {t('table.status')}
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-stone-500 dark:text-stone-400 uppercase">
                {t('table.actions')}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-200 dark:divide-stone-800">
            {payouts.map((p) => {
              const isEditing = editingId === p.id
              return (
                <tr key={p.id}>
                  <td className="px-4 py-3 text-stone-900 dark:text-stone-100">
                    {p.potterName} (#{p.potterId})
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-stone-700 dark:text-stone-300">
                    {p.month}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap tabular-nums text-stone-900 dark:text-stone-100">
                    {formatYen(p.netAmount)}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap tabular-nums text-stone-600 dark:text-stone-400">
                    {(p.commissionRate * 100).toFixed(0)}%
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    {isEditing ? (
                      <select
                        value={editStatus}
                        onChange={(e) =>
                          setEditStatus(e.target.value as PayoutStatus)
                        }
                        className="rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#161412] text-stone-900 dark:text-stone-100 px-2 py-1 text-sm"
                      >
                        {PAYOUT_ENUM_OPTIONS.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <StatusBadge status={p.status} type="payout" />
                    )}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap space-x-2">
                    {isEditing ? (
                      <>
                        <Button
                          variant="primary"
                          disabled={isSaving}
                          onClick={() => void handleSave(p.id)}
                        >
                          {t('actions.save')}
                        </Button>
                        <Button
                          variant="secondary"
                          onClick={() => setEditingId(null)}
                        >
                          {t('actions.cancel')}
                        </Button>
                      </>
                    ) : (
                      <Button
                        variant="secondary"
                        onClick={() => {
                          setEditingId(p.id)
                          setEditStatus(p.status)
                        }}
                      >
                        {t('actions.edit')}
                      </Button>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
