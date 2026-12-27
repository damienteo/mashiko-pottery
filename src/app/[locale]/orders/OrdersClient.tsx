'use client'

import { useEffect, useState } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import Button, { buttonStyles } from '@/components/ui/Button'
import Breadcrumb from '@/components/ui/Breadcrumb'
import IntentLink from '@/components/ui/IntentLink'
import SmartImage from '@/components/ui/SmartImage'
import { toR2ThumbUrl } from '@/lib/r2/urls'
import StatusBadge from '@/components/ui/StatusBadge'
import { formatYen } from '@/utils/format'

interface CustomerOrderItem {
  id: number
  productId: number
  quantity: number
  price: number
  title: string
  image: string | null
}

interface CustomerOrder {
  id: number
  orderNumber: string
  status: string
  total: number
  address: string
  trackingNumber: string | null
  items: CustomerOrderItem[]
}

export default function OrdersClient() {
  const t = useTranslations('checkout.history')
  const tCommon = useTranslations('common')
  const tConfirmation = useTranslations('checkout.confirmation')
  const locale = useLocale()

  const [orders, setOrders] = useState<CustomerOrder[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadOrders = async () => {
    setIsLoading(true)
    setError(null)
    try {
      const res = await fetch(
        `/api/orders?locale=${encodeURIComponent(locale)}`,
        { cache: 'no-store' }
      )
      if (!res.ok) throw new Error('Failed to load orders')
      const data = (await res.json()) as CustomerOrder[]
      setOrders(Array.isArray(data) ? data : [])
    } catch {
      setError(t('fetchError'))
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    void loadOrders()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locale])

  if (isLoading) {
    return (
      <div
        className="max-w-4xl mx-auto px-4 py-10 sm:px-6 lg:px-8 space-y-6"
        aria-busy="true"
        aria-label={tCommon('loading')}
      >
        <div className="h-4 w-28 rounded bg-stone-200 dark:bg-stone-800 animate-pulse" />
        <div className="h-9 w-48 rounded bg-stone-200 dark:bg-stone-800 animate-pulse" />
        <div className="h-36 rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#201d1a] animate-pulse" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 text-center space-y-4">
        <p className="text-red-600 dark:text-red-400">{error}</p>
        <Button variant="secondary" onClick={() => void loadOrders()}>
          {tCommon('errorPage.retry')}
        </Button>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div className="border-b border-stone-200 dark:border-stone-800 pb-5">
        <Breadcrumb
          items={[
            { label: tCommon('site.title'), href: `/${locale}` },
            { label: t('title') },
          ]}
          className="mb-4"
        />
        <h1 className="text-3xl font-serif font-semibold text-stone-900 dark:text-stone-100">
          {t('title')}
        </h1>
        <p className="mt-2 text-sm text-stone-600 dark:text-stone-400">
          {t('subtitle')}
        </p>
      </div>

      {orders.length === 0 ? (
        <section className="rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#201d1a] p-12 text-center space-y-4">
          <p className="font-serif text-lg text-stone-700 dark:text-stone-300">
            {t('empty')}
          </p>
          <IntentLink
            href={`/${locale}/products`}
            className={buttonStyles({ variant: 'primary' })}
          >
            {t('browseProducts')}
          </IntentLink>
        </section>
      ) : (
        <ul className="space-y-6">
          {orders.map((order) => (
            <li
              key={order.id}
              className="rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#201d1a] p-5 sm:p-6 shadow-xs space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 dark:border-stone-800 pb-4">
                <div>
                  <p className="text-xs uppercase tracking-wider text-stone-500 dark:text-stone-400">
                    {t('orderNumber')}
                  </p>
                  <p className="font-mono text-base font-semibold text-stone-900 dark:text-stone-100">
                    {order.orderNumber}
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <StatusBadge status={order.status} type="order" />
                  <p className="text-base font-semibold text-stone-900 dark:text-stone-100 tabular-nums">
                    {formatYen(order.total)}
                  </p>
                </div>
              </div>

              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <div>
                  <dt className="text-xs font-medium text-stone-500 dark:text-stone-400">
                    {t('shippingAddress')}
                  </dt>
                  <dd className="text-stone-800 dark:text-stone-200 mt-0.5 break-words">
                    {order.address}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-stone-500 dark:text-stone-400">
                    {t('trackingNumber')}
                  </dt>
                  <dd className="mt-0.5 font-mono text-stone-800 dark:text-stone-200">
                    {order.trackingNumber || (
                      <span className="font-sans text-stone-500 dark:text-stone-400">
                        {t('trackingPending')}
                      </span>
                    )}
                  </dd>
                </div>
              </dl>

              {order.items.length > 0 && (
                <div className="pt-2 border-t border-stone-100 dark:border-stone-800/80">
                  <p className="text-xs font-medium text-stone-500 dark:text-stone-400 mb-2">
                    {tConfirmation('items')}
                  </p>
                  <ul className="divide-y divide-stone-100 dark:divide-stone-800/70">
                    {order.items.map((item) => (
                      <li
                        key={item.id}
                        className="py-2.5 flex items-center justify-between gap-4 text-sm"
                      >
                        <IntentLink
                          href={`/${locale}/products/${item.productId}`}
                          className="flex items-center gap-3 min-w-0 group"
                        >
                          {item.image ? (
                            <div className="w-12 h-12 relative shrink-0 overflow-hidden rounded bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700">
                              <SmartImage
                                src={toR2ThumbUrl(item.image)}
                                alt={item.title}
                                fill
                                sizes="48px"
                                className="object-cover"
                              />
                            </div>
                          ) : null}
                          <span className="font-serif text-stone-900 dark:text-stone-100 group-hover:text-[#9A4D2A] dark:group-hover:text-[#d47b52] transition-colors truncate">
                            {item.title} × {item.quantity}
                          </span>
                        </IntentLink>
                        <span className="tabular-nums text-stone-700 dark:text-stone-300 shrink-0">
                          {formatYen(item.price * item.quantity)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
