'use client'

import { useEffect, useState } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { formatYen } from '@/utils/format'
import Button from '@/components/ui/Button'
import StatusBadge from '@/components/ui/StatusBadge'
import { useToast } from '@/components/ui/Toast'

interface SellerOrderItem {
  id: number
  productId: number
  quantity: number
  price: number
  title: string
  image: string | null
}

interface SellerOrderRow {
  id: number
  orderNumber: string
  status: string
  total: number
  address: string
  trackingNumber: string | null
  items: SellerOrderItem[]
}

export default function SellerOrdersClient() {
  const t = useTranslations('seller.orders')
  const locale = useLocale()
  const { success, error: toastError } = useToast()

  const [orders, setOrders] = useState<SellerOrderRow[]>([])
  const [loading, setLoading] = useState(true)
  const [draftStatus, setDraftStatus] = useState<Record<number, string>>({})
  const [draftTracking, setDraftTracking] = useState<Record<number, string>>({})
  const [savingId, setSavingId] = useState<number | null>(null)

  useEffect(() => {
    let cancelled = false
    fetch(`/api/seller/orders?locale=${encodeURIComponent(locale)}`)
      .then((res) => (res.ok ? res.json() : []))
      .then((data: SellerOrderRow[]) => {
        if (cancelled) return
        const rows = Array.isArray(data) ? data : []
        setOrders(rows)
        const sMap: Record<number, string> = {}
        const tMap: Record<number, string> = {}
        for (const r of rows) {
          sMap[r.id] = r.status
          tMap[r.id] = r.trackingNumber ?? ''
        }
        setDraftStatus(sMap)
        setDraftTracking(tMap)
      })
      .catch(() => {
        if (!cancelled) setOrders([])
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [locale])

  const handleSave = async (orderId: number) => {
    if (savingId !== null) return
    setSavingId(orderId)
    try {
      const res = await fetch(`/api/seller/orders/${orderId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: draftStatus[orderId],
          trackingNumber: draftTracking[orderId] ?? '',
        }),
      })
      if (!res.ok) {
        toastError(t('saveError'))
        return
      }
      const updated = (await res.json()) as {
        status: string
        trackingNumber: string | null
      }
      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId
            ? {
                ...o,
                status: updated.status,
                trackingNumber: updated.trackingNumber,
              }
            : o
        )
      )
      success(t('saveSuccess'))
    } catch {
      toastError(t('saveError'))
    } finally {
      setSavingId(null)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-serif font-semibold text-stone-900 dark:text-stone-100">
          {t('title')}
        </h1>
        <p className="text-sm text-stone-600 dark:text-stone-400 mt-1">
          {t('description')}
        </p>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[0, 1].map((i) => (
            <div
              key={i}
              className="h-32 rounded-lg bg-stone-100 dark:bg-stone-800 animate-pulse"
            />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <p className="text-sm text-stone-500 dark:text-stone-400 py-8 text-center">
          {t('empty')}
        </p>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <div
              key={order.id}
              className="rounded-lg border border-stone-200 dark:border-stone-800 p-4 sm:p-5 space-y-4 bg-stone-50/50 dark:bg-[#1a1714]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <span className="font-mono text-sm font-semibold text-stone-900 dark:text-stone-100">
                    {order.orderNumber}
                  </span>
                  <StatusBadge status={order.status} type="order" />
                </div>
                <span className="text-sm font-semibold text-stone-900 dark:text-stone-100 tabular-nums">
                  {formatYen(order.total)}
                </span>
              </div>

              <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed break-words">
                {order.address}
              </p>

              <ul className="divide-y divide-stone-200 dark:divide-stone-800 text-sm">
                {order.items.map((item) => (
                  <li
                    key={item.id}
                    className="py-2 flex items-center justify-between gap-3"
                  >
                    <span className="text-stone-800 dark:text-stone-200">
                      {item.title} × {item.quantity}
                    </span>
                    <span className="text-stone-600 dark:text-stone-400 tabular-nums shrink-0">
                      {formatYen(item.price * item.quantity)}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="flex flex-col sm:flex-row gap-3 pt-2 border-t border-stone-200 dark:border-stone-800">
                <select
                  aria-label={t('statusLabel')}
                  value={draftStatus[order.id] ?? order.status}
                  onChange={(e) =>
                    setDraftStatus((prev) => ({
                      ...prev,
                      [order.id]: e.target.value,
                    }))
                  }
                  className="h-10 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#161412] px-3 text-sm text-stone-900 dark:text-stone-100"
                >
                  <option value="Processing">{t('statuses.processing')}</option>
                  <option value="Packed">{t('statuses.packed')}</option>
                  <option value="Shipped">{t('statuses.shipped')}</option>
                </select>
                <input
                  type="text"
                  value={draftTracking[order.id] ?? ''}
                  onChange={(e) =>
                    setDraftTracking((prev) => ({
                      ...prev,
                      [order.id]: e.target.value,
                    }))
                  }
                  placeholder={t('trackingPlaceholder')}
                  aria-label={t('trackingPlaceholder')}
                  className="flex-1 min-w-0 h-10 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#161412] px-3 text-sm text-stone-900 dark:text-stone-100 placeholder:text-stone-400 dark:placeholder:text-stone-500"
                />
                <Button
                  type="button"
                  variant="primary"
                  disabled={savingId === order.id}
                  onClick={() => void handleSave(order.id)}
                  className="h-10 px-4 text-sm shrink-0"
                >
                  {savingId === order.id ? t('saving') : t('save')}
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
