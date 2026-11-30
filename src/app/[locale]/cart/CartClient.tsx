'use client'

import { useEffect, useState } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import Link from 'next/link'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import {
  clearCart,
  fetchCart,
  removeFromCart,
  selectCartCount,
  selectCartError,
  selectCartFetchedLocale,
  selectCartItems,
  selectCartLoading,
  selectCartTotal,
  updateQuantity,
} from '@/store/cartSlice'
import { loadCartFromStorage } from '@/store/localStorage'
import { selectCurrentUser } from '@/store/user/authSlice'
import Button from '@/components/ui/Button'
import SmartImage from '@/components/ui/SmartImage'
import { useToast } from '@/components/ui/Toast'
import { logPurchase } from '@/lib/analytics'

interface ConfirmedOrder {
  id: string
  totalAmount: number
  createdAt?: string
}

export default function CartClient() {
  const t = useTranslations()
  const dispatch = useAppDispatch()

  const items = useAppSelector(selectCartItems)
  const isLoading = useAppSelector(selectCartLoading)
  const error = useAppSelector(selectCartError)
  const fetchedLocale = useAppSelector(selectCartFetchedLocale)
  const cartCount = useAppSelector(selectCartCount)
  const cartTotal = useAppSelector(selectCartTotal)
  const user = useAppSelector(selectCurrentUser)
  const locale = useLocale()

  const { success, error: toastError } = useToast()
  const [hasMounted, setHasMounted] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [confirmedOrder, setConfirmedOrder] = useState<ConfirmedOrder | null>(
    null
  )

  useEffect(() => {
    setHasMounted(true)
  }, [])

  useEffect(() => {
    document.title = `${t('cart.title')} (${cartCount}) — Mashiko Pottery`
  }, [cartCount, t])

  useEffect(() => {
    if (
      user &&
      fetchedLocale !== locale &&
      loadCartFromStorage().length === 0
    ) {
      void dispatch(fetchCart(locale))
    }
  }, [dispatch, user, locale, fetchedLocale])

  const handlePurchase = async () => {
    if (isSubmitting || items.length === 0) return
    setIsSubmitting(true)
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items }),
      })
      if (!res.ok) throw new Error('Purchase failed')
      const order: ConfirmedOrder = await res.json()

      const numericId =
        Number(String(order.id).replace(/\D/g, '')) || Date.now()
      logPurchase({
        id: numericId,
        total: order.totalAmount ?? cartTotal,
        items: items.map((item) => ({
          id: item.id,
          quantity: item.quantity,
          price: item.price,
        })),
      })

      dispatch(clearCart())
      setConfirmedOrder({
        id: String(order.id),
        totalAmount: order.totalAmount ?? cartTotal,
        createdAt: order.createdAt,
      })
      success(t('checkout.success'))
    } catch {
      toastError(t('checkout.error'))
    } finally {
      setIsSubmitting(false)
    }
  }

  if (!hasMounted || isLoading) {
    return <p className="p-8 text-center">{t('common.loading')}</p>
  }
  if (error)
    return <p className="p-8 text-center text-red-600">{t('common.error')}</p>

  if (confirmedOrder) {
    return (
      <div className="max-w-2xl mx-auto p-8">
        <section
          aria-live="polite"
          className="rounded-lg border border-green-200 dark:border-green-800 bg-green-50/70 dark:bg-green-950/40 p-6 sm:p-8 text-center shadow-sm"
        >
          <h1 className="text-2xl font-serif font-semibold text-gray-900 dark:text-stone-100 mb-2">
            {t('checkout.confirmation.title')}
          </h1>
          <p className="text-sm text-gray-700 dark:text-stone-300 mb-4">
            {t('checkout.confirmation.demoNotice')}
          </p>
          <dl className="inline-grid grid-cols-[auto,1fr] gap-x-4 gap-y-2 text-left text-sm bg-white/80 dark:bg-[#1f1c19] rounded-md border border-green-100 dark:border-green-900 px-5 py-4 mb-6">
            <dt className="font-medium text-gray-600 dark:text-stone-400">
              {t('checkout.confirmation.orderId')}
            </dt>
            <dd className="font-mono text-gray-900 dark:text-stone-100">
              {confirmedOrder.id}
            </dd>
            <dt className="font-medium text-gray-600 dark:text-stone-400">
              {t('checkout.confirmation.total')}
            </dt>
            <dd className="font-semibold text-gray-900 dark:text-stone-100">
              ¥{confirmedOrder.totalAmount.toLocaleString()}
            </dd>
          </dl>
          <div>
            <Link href={`/${locale}/products`}>
              <Button variant="primary">{t('cart.continueShopping')}</Button>
            </Link>
          </div>
        </section>
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-serif font-semibold text-stone-900 dark:text-stone-100 mb-8">
        {t('cart.title')}
      </h1>
      {items.length > 0 ? (
        <div className="lg:grid lg:grid-cols-12 lg:gap-10 items-start">
          <ul className="lg:col-span-8 divide-y divide-stone-200 dark:divide-stone-800 border-t border-b border-stone-200 dark:border-stone-800 bg-white dark:bg-[#201d1a] rounded-lg px-4 sm:px-6">
            {items.map((item) => (
              <li
                key={item.id}
                className="py-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
              >
                <div className="flex items-center gap-4 min-w-0">
                  {item.image ? (
                    <div className="w-20 h-20 relative shrink-0 overflow-hidden rounded-md bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700">
                      <SmartImage
                        src={item.image}
                        alt={item.title}
                        fill
                        sizes="80px"
                        className="object-cover"
                      />
                    </div>
                  ) : (
                    <div
                      className="w-20 h-20 shrink-0 rounded-md bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 flex items-center justify-center text-xs text-stone-400 dark:text-stone-500"
                      aria-label={t('cart.noImage')}
                    >
                      {t('cart.noImage')}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="font-serif font-medium text-stone-900 dark:text-stone-100 break-words">
                      {item.title}
                    </p>
                    <p className="text-sm text-stone-600 dark:text-stone-400 tabular-nums mt-0.5">
                      {t('cart.unitPrice')}: ¥{item.price.toLocaleString()}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between sm:justify-end gap-4 sm:gap-6">
                  <div className="inline-flex items-center rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#161412]">
                    <button
                      type="button"
                      aria-label={t('cart.decreaseQuantity')}
                      onClick={() =>
                        dispatch(
                          updateQuantity({
                            id: item.id,
                            quantity: item.quantity - 1,
                          })
                        )
                      }
                      className="px-3 py-1 text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors cursor-pointer"
                    >
                      −
                    </button>
                    <span className="px-3 py-1 text-sm font-medium text-stone-900 dark:text-stone-100 min-w-[2rem] text-center tabular-nums">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      aria-label={t('cart.increaseQuantity')}
                      disabled={
                        typeof item.stock === 'number' &&
                        item.stock > 0 &&
                        item.quantity >= item.stock
                      }
                      onClick={() =>
                        dispatch(
                          updateQuantity({
                            id: item.id,
                            quantity: item.quantity + 1,
                          })
                        )
                      }
                      className="px-3 py-1 text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                    >
                      +
                    </button>
                  </div>

                  <span className="text-sm font-medium text-stone-900 dark:text-stone-100 min-w-[6rem] text-right tabular-nums">
                    {t('cart.lineTotal')}: ¥
                    {(item.price * item.quantity).toLocaleString()}
                  </span>

                  <button
                    type="button"
                    onClick={() => dispatch(removeFromCart(item.id))}
                    className="text-xs font-medium text-stone-500 dark:text-stone-400 hover:text-red-700 dark:hover:text-red-400 hover:underline cursor-pointer"
                  >
                    {t('cart.remove')}
                  </button>
                </div>
              </li>
            ))}
          </ul>

          <aside className="mt-8 lg:mt-0 lg:col-span-4 lg:sticky lg:top-24 rounded-lg border border-stone-200 dark:border-stone-800 bg-stone-100 dark:bg-[#201d1a] p-6 space-y-5">
            <h2 className="text-lg font-serif font-semibold text-stone-900 dark:text-stone-100">
              {t('cart.orderSummary')}
            </h2>

            <dl className="space-y-3 text-sm border-y border-stone-200 dark:border-stone-800 py-4">
              <div className="flex justify-between text-stone-600 dark:text-stone-400">
                <dt>{t('cart.quantity')}</dt>
                <dd className="tabular-nums">{cartCount}</dd>
              </div>
              <div className="flex justify-between text-base font-semibold text-stone-900 dark:text-stone-100">
                <dt>{t('cart.total')}</dt>
                <dd className="tabular-nums">¥{cartTotal.toLocaleString()}</dd>
              </div>
            </dl>

            <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
              {t('cart.shippingNote')}
            </p>

            {user ? (
              <Button
                variant="primary"
                className="w-full"
                disabled={isSubmitting}
                onClick={() => {
                  void handlePurchase()
                }}
              >
                {isSubmitting ? t('checkout.processing') : t('checkout.button')}
              </Button>
            ) : (
              <div className="space-y-3">
                <p className="text-xs text-stone-600 dark:text-stone-400">
                  {t('checkout.loginRequired')}
                </p>
                <Link
                  href={`/${locale}/login?callback=${encodeURIComponent(
                    `/${locale}/cart`
                  )}`}
                  className="block"
                >
                  <Button variant="primary" className="w-full">
                    {t('common.login.title')}
                  </Button>
                </Link>
              </div>
            )}
          </aside>
        </div>
      ) : (
        <section
          className="flex flex-col items-center justify-center py-20 rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#201d1a]"
          aria-live="polite"
        >
          <p className="text-lg font-serif text-stone-700 dark:text-stone-300 mb-4">
            {t('cart.empty')}
          </p>
          <Link href={`/${locale}/products`}>
            <Button variant="primary">{t('cart.continueShopping')}</Button>
          </Link>
        </section>
      )}
    </div>
  )
}
