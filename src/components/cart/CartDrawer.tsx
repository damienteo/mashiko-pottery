'use client'

import { useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'
import { useLocale, useTranslations } from 'next-intl'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import {
  removeFromCart,
  selectCartCount,
  selectCartItems,
  selectCartTotal,
  updateQuantity,
} from '@/store/cartSlice'
import { closeCartDrawer, selectCartDrawerOpen } from '@/store/uiSlice'
import { FREE_STANDARD_SHIPPING_THRESHOLD_YEN } from '@/lib/payments/config'
import { toR2ThumbUrl } from '@/lib/r2/urls'
import { formatYen } from '@/utils/format'
import SmartImage from '@/components/ui/SmartImage'
import IntentLink from '@/components/ui/IntentLink'
import ApproxPrice from '@/components/currency/ApproxPrice'
import { buttonStyles } from '@/components/ui/Button'
import type { Locale } from '@/types/i18n'

export default function CartDrawer() {
  const isOpen = useAppSelector(selectCartDrawerOpen)
  const items = useAppSelector(selectCartItems)
  const count = useAppSelector(selectCartCount)
  const subtotal = useAppSelector(selectCartTotal)
  const dispatch = useAppDispatch()
  const t = useTranslations('cart')
  const locale = useLocale() as Locale
  const pathname = usePathname()

  // Close drawer only when pathname actually changes (not on initial mount)
  const prevPathnameRef = useRef(pathname)
  useEffect(() => {
    if (prevPathnameRef.current !== pathname) {
      prevPathnameRef.current = pathname
      if (isOpen) {
        dispatch(closeCartDrawer())
      }
    }
  }, [pathname, isOpen, dispatch])

  // Escape key & scroll lock while open
  useEffect(() => {
    if (!isOpen) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') dispatch(closeCartDrawer())
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [isOpen, dispatch])

  if (!isOpen) return null

  const remaining = Math.max(0, FREE_STANDARD_SHIPPING_THRESHOLD_YEN - subtotal)
  const shippingProgress = Math.min(
    100,
    Math.round((subtotal / FREE_STANDARD_SHIPPING_THRESHOLD_YEN) * 100)
  )
  const unlockedFreeShipping = subtotal >= FREE_STANDARD_SHIPPING_THRESHOLD_YEN

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={t('title')}
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-stone-950/45 backdrop-blur-[1px] transition-opacity"
        onClick={() => dispatch(closeCartDrawer())}
        aria-hidden="true"
      />

      {/* Drawer panel */}
      <div className="relative z-10 flex h-full w-full max-w-md flex-col bg-[#faf7f2] dark:bg-[#161412] text-stone-900 dark:text-stone-100 shadow-2xl border-l border-stone-200 dark:border-stone-800">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-stone-200 dark:border-stone-800">
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-serif font-semibold">{t('title')}</h2>
            <span className="inline-flex items-center justify-center min-w-[22px] h-[22px] px-1.5 rounded-full bg-stone-200 dark:bg-stone-800 text-xs font-semibold tabular-nums text-stone-700 dark:text-stone-300">
              {count}
            </span>
          </div>
          <button
            type="button"
            onClick={() => dispatch(closeCartDrawer())}
            aria-label={t('closeDrawer')}
            className="inline-flex items-center justify-center min-w-10 min-h-10 -mr-2 rounded-md text-stone-500 hover:text-stone-900 hover:bg-stone-200/70 dark:text-stone-400 dark:hover:text-stone-100 dark:hover:bg-stone-800 transition-colors cursor-pointer"
          >
            <svg
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M18 6 6 18" />
              <path d="m6 6 12 12" />
            </svg>
          </button>
        </div>

        {/* Free-shipping progress bar */}
        {items.length > 0 && (
          <div className="px-5 py-3 bg-stone-100/80 dark:bg-[#1f1c19] border-b border-stone-200 dark:border-stone-800">
            <p className="text-xs font-medium text-stone-700 dark:text-stone-300 mb-2">
              {unlockedFreeShipping
                ? t('freeShippingUnlocked')
                : t('freeShippingRemaining', {
                    amount: formatYen(remaining),
                  })}
            </p>
            <div
              className="h-1.5 w-full rounded-full bg-stone-200 dark:bg-stone-800 overflow-hidden"
              role="progressbar"
              aria-valuenow={shippingProgress}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  unlockedFreeShipping
                    ? 'bg-emerald-600 dark:bg-emerald-500'
                    : 'bg-[#9A4D2A] dark:bg-[#d47b52]'
                }`}
                style={{ width: `${shippingProgress}%` }}
              />
            </div>
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center text-center py-16">
              <p className="text-sm text-stone-600 dark:text-stone-400 mb-5">
                {t('empty')}
              </p>
              <IntentLink
                href={`/${locale}/products`}
                onClick={() => dispatch(closeCartDrawer())}
                className={buttonStyles({
                  variant: 'primary',
                  className: 'px-5 py-2.5 text-sm',
                })}
              >
                {t('continueShopping')}
              </IntentLink>
            </div>
          ) : (
            <ul className="divide-y divide-stone-200 dark:divide-stone-800">
              {items.map((item) => {
                const maxStock =
                  typeof item.stock === 'number' && item.stock > 0
                    ? item.stock
                    : undefined
                const atMax =
                  typeof maxStock === 'number' && item.quantity >= maxStock

                return (
                  <li key={item.id} className="py-4 flex gap-3.5">
                    <IntentLink
                      href={`/${locale}/products/${item.id}`}
                      onClick={() => dispatch(closeCartDrawer())}
                      className="relative h-20 w-20 shrink-0 rounded-md overflow-hidden bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700"
                    >
                      {item.image ? (
                        <SmartImage
                          src={toR2ThumbUrl(item.image)}
                          alt={item.title}
                          fill
                          sizes="80px"
                          className="object-cover"
                        />
                      ) : (
                        <span className="flex h-full w-full items-center justify-center text-[10px] text-stone-400">
                          {t('noImage')}
                        </span>
                      )}
                    </IntentLink>

                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div className="flex items-start justify-between gap-2">
                        <IntentLink
                          href={`/${locale}/products/${item.id}`}
                          onClick={() => dispatch(closeCartDrawer())}
                          className="text-sm font-medium text-stone-900 dark:text-stone-100 hover:text-[#9A4D2A] dark:hover:text-[#e39169] line-clamp-2 leading-snug"
                        >
                          {item.title}
                        </IntentLink>
                        <button
                          type="button"
                          onClick={() => dispatch(removeFromCart(item.id))}
                          aria-label={`${t('remove')} ${item.title}`}
                          className="text-xs text-stone-400 hover:text-red-600 dark:hover:text-red-400 transition-colors cursor-pointer shrink-0"
                        >
                          {t('remove')}
                        </button>
                      </div>

                      <div className="mt-2 flex items-center justify-between gap-2">
                        <div className="inline-flex items-center rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#1f1c19]">
                          <button
                            type="button"
                            onClick={() =>
                              item.quantity <= 1
                                ? dispatch(removeFromCart(item.id))
                                : dispatch(
                                    updateQuantity({
                                      id: item.id,
                                      quantity: item.quantity - 1,
                                    })
                                  )
                            }
                            aria-label={t('decreaseQuantity')}
                            className="px-2.5 py-1 text-xs text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
                          >
                            −
                          </button>
                          <span className="px-2.5 text-xs font-medium tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            disabled={atMax}
                            onClick={() =>
                              dispatch(
                                updateQuantity({
                                  id: item.id,
                                  quantity: item.quantity + 1,
                                })
                              )
                            }
                            aria-label={t('increaseQuantity')}
                            className="px-2.5 py-1 text-xs text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                          >
                            +
                          </button>
                        </div>

                        <div className="text-right">
                          <p className="text-sm font-semibold tabular-nums text-stone-900 dark:text-stone-100">
                            {formatYen(item.price * item.quantity)}
                          </p>
                          <ApproxPrice
                            amountYen={item.price * item.quantity}
                            locale={locale}
                            className="block text-[11px] text-stone-500 dark:text-stone-400 tabular-nums"
                          />
                        </div>
                      </div>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="border-t border-stone-200 dark:border-stone-800 px-5 py-4 bg-white/80 dark:bg-[#1b1815] space-y-3">
            <div className="flex items-baseline justify-between">
              <span className="text-sm font-medium text-stone-600 dark:text-stone-400">
                {t('total')}
              </span>
              <div className="text-right">
                <span className="text-lg font-semibold tabular-nums text-stone-900 dark:text-stone-100">
                  {formatYen(subtotal)}
                </span>
                <ApproxPrice
                  amountYen={subtotal}
                  locale={locale}
                  className="block text-xs text-stone-500 dark:text-stone-400 tabular-nums"
                />
              </div>
            </div>
            <p className="text-[11px] text-stone-500 dark:text-stone-400 leading-relaxed">
              {t('shippingNote')}
            </p>
            <div className="grid grid-cols-1 gap-2 pt-1">
              <IntentLink
                href={`/${locale}/cart`}
                onClick={() => dispatch(closeCartDrawer())}
                className={buttonStyles({
                  variant: 'primary',
                  className: 'w-full justify-center py-2.5 text-sm font-medium',
                })}
              >
                {t('proceedToCheckout')}
              </IntentLink>
              <IntentLink
                href={`/${locale}/cart`}
                onClick={() => dispatch(closeCartDrawer())}
                className="w-full text-center py-1.5 text-xs font-medium text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 hover:underline underline-offset-4"
              >
                {t('viewFullCart')}
              </IntentLink>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
