'use client'

import { useEffect, useState } from 'react'
import { useTranslations } from 'next-intl'
import Button from '@/components/ui/Button'
import StatusBadge from '@/components/ui/StatusBadge'
import { useToast } from '@/components/ui/Toast'
import { orderStatusOptions, type OrderStatus } from '@/constants/orderStatus'
import { formatYen } from '@/utils/format'

interface AdminOrderRow {
  id: number
  orderNumber: string
  customerName: string
  customerEmail: string
  status: string
  total: number
  address: string
  trackingNumber: string | null
  itemCount: number
}

export default function AdminOrdersClient() {
  const t = useTranslations('admin.pages.orders')
  const { success, error: toastError } = useToast()

  const [orders, setOrders] = useState<AdminOrderRow[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [editStatus, setEditStatus] = useState<OrderStatus>('Processing')
  const [editTracking, setEditTracking] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  const loadOrders = async () => {
    setIsLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/admin/orders', { cache: 'no-store' })
      if (!res.ok) throw new Error('Failed to load orders')
      const data = (await res.json()) as AdminOrderRow[]
      setOrders(Array.isArray(data) ? data : [])
    } catch {
      setError(t('error'))
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    void loadOrders()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleSave = async (id: number) => {
    if (isSaving) return
    setIsSaving(true)
    try {
      const res = await fetch('/api/admin/orders', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id,
          status: editStatus,
          trackingNumber: editTracking.trim() || null,
        }),
      })
      if (!res.ok) throw new Error('Failed to update order')
      const updated = (await res.json()) as {
        id: number
        status: string
        trackingNumber: string | null
      }
      setOrders((prev) =>
        prev.map((row) =>
          row.id === id
            ? {
                ...row,
                status: updated.status,
                trackingNumber: updated.trackingNumber,
              }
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
        <Button onClick={() => void loadOrders()}>{t('retry')}</Button>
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
                Order
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-stone-500 dark:text-stone-400 uppercase">
                Customer
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-stone-500 dark:text-stone-400 uppercase">
                {t('total')}
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-stone-500 dark:text-stone-400 uppercase">
                Status
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-stone-500 dark:text-stone-400 uppercase">
                Tracking
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-stone-500 dark:text-stone-400 uppercase">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-200 dark:divide-stone-800">
            {orders.map((order) => {
              const isEditing = editingId === order.id
              return (
                <tr key={order.id}>
                  <td className="px-4 py-3 whitespace-nowrap font-mono text-stone-900 dark:text-stone-100">
                    {order.orderNumber}
                  </td>
                  <td className="px-4 py-3 text-stone-700 dark:text-stone-300">
                    <div>{order.customerName}</div>
                    <div className="text-xs text-stone-500 dark:text-stone-400">
                      {order.customerEmail}
                    </div>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap tabular-nums text-stone-900 dark:text-stone-100">
                    {formatYen(order.total)}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    {isEditing ? (
                      <select
                        value={editStatus}
                        onChange={(e) =>
                          setEditStatus(e.target.value as OrderStatus)
                        }
                        className="rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#161412] text-stone-900 dark:text-stone-100 px-2 py-1 text-sm"
                      >
                        {orderStatusOptions.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <StatusBadge status={order.status} type="order" />
                    )}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap font-mono text-xs text-stone-700 dark:text-stone-300">
                    {isEditing ? (
                      <input
                        type="text"
                        value={editTracking}
                        onChange={(e) => setEditTracking(e.target.value)}
                        placeholder="JP-123456789"
                        className="rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#161412] text-stone-900 dark:text-stone-100 px-2 py-1 text-xs w-36"
                      />
                    ) : (
                      order.trackingNumber || '—'
                    )}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap space-x-2">
                    {isEditing ? (
                      <>
                        <Button
                          variant="primary"
                          disabled={isSaving}
                          onClick={() => void handleSave(order.id)}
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
                          setEditingId(order.id)
                          setEditStatus(order.status as OrderStatus)
                          setEditTracking(order.trackingNumber ?? '')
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
