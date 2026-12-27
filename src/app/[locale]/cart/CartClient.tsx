'use client'

import { useEffect, useRef, useState } from 'react'
import dynamic from 'next/dynamic'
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
import { selectUserProfile } from '@/store/user/userSlice'
import Button, { buttonStyles } from '@/components/ui/Button'
import Breadcrumb from '@/components/ui/Breadcrumb'
import IntentLink from '@/components/ui/IntentLink'
import SmartImage from '@/components/ui/SmartImage'
import { useToast } from '@/components/ui/Toast'
import { formatYen } from '@/utils/format'
import { toR2ThumbUrl } from '@/lib/r2/urls'
import ApproxPrice from '@/components/currency/ApproxPrice'
import {
  logAddPaymentInfo,
  logBeginCheckout,
  logPurchase,
  logRemoveFromCart,
  logViewCart,
} from '@/lib/analytics'
import type { CheckoutSubmitPayload } from '@/components/cart/CheckoutForm'
import type { PaymentIntentResult, ShippingAddress } from '@/lib/payments/types'

const CheckoutForm = dynamic(() => import('@/components/cart/CheckoutForm'), {
  ssr: false,
  loading: () => (
    <div className="rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#201d1a] p-6 space-y-4 animate-pulse">
      <div className="h-6 w-44 rounded bg-stone-200 dark:bg-stone-800" />
      <div className="h-10 rounded bg-stone-100 dark:bg-stone-800" />
      <div className="h-10 rounded bg-stone-100 dark:bg-stone-800" />
      <div className="h-24 rounded bg-stone-100 dark:bg-stone-800" />
    </div>
  ),
})

interface ConfirmedOrder {
  id: string
  orderNumber?: string
  status?: string
  mode?: 'demo' | 'live'
  payment?: PaymentIntentResult
  shippingAddress?: ShippingAddress
  items?: {
    productId: number
    title: string
    unitPrice: number
    quantity: number
  }[]
  subtotal?: number
  shippingFee?: number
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
  const userProfile = useAppSelector(selectUserProfile)
  const locale = useLocale()

  const { success, error: toastError } = useToast()
  const [hasMounted, setHasMounted] = useState(false)
  const [isCheckingOut, setIsCheckingOut] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [confirmedOrder, setConfirmedOrder] = useState<ConfirmedOrder | null>(
    null
  )
  const [promoInput, setPromoInput] = useState('')
  const [appliedPromo, setAppliedPromo] = useState<{
    code: string
    discount: number
    isPercent: boolean
    discountAmount: number
  } | null>(null)
  const [promoError, setPromoError] = useState<string | null>(null)
  const [isApplyingPromo, setIsApplyingPromo] = useState(false)

  const hasTrackedCartView = useRef(false)

  useEffect(() => {
    setHasMounted(true)
  }, [])

  useEffect(() => {
    if (!hasMounted || isLoading || items.length === 0) return
    if (hasTrackedCartView.current) return
    hasTrackedCartView.current = true
    logViewCart(
      items.map((item) => ({
        id: item.id,
        title: item.title,
        price: item.price,
        quantity: item.quantity,
      })),
      cartTotal
    )
  }, [hasMounted, isLoading, items, cartTotal])

  useEffect(() => {
    document.title = `${t('cart.title')} (${cartCount}) – Mashiko Concept Demo`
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

  const handleApplyPromo = async (e: React.FormEvent) => {
    e.preventDefault()
    const code = promoInput.trim()
    if (!code || isApplyingPromo) return
    setPromoError(null)
    setIsApplyingPromo(true)
    try {
      const res = await fetch('/api/promo/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, subtotal: cartTotal }),
      })
      if (!res.ok) {
        setAppliedPromo(null)
        setPromoError(t('checkout.promo.invalid'))
        return
      }
      const data = (await res.json()) as {
        code: string
        discount: number
        isPercent: boolean
        discountAmount: number
      }
      setAppliedPromo(data)
      setPromoInput('')
    } catch {
      setPromoError(t('checkout.promo.invalid'))
    } finally {
      setIsApplyingPromo(false)
    }
  }

  const effectiveDiscount = appliedPromo
    ? Math.min(
        cartTotal,
        appliedPromo.isPercent
          ? Math.round((cartTotal * appliedPromo.discount) / 100)
          : Math.round(appliedPromo.discount)
      )
    : 0
  const discountedCartTotal = Math.max(0, cartTotal - effectiveDiscount)

  const handlePurchase = async (payload: CheckoutSubmitPayload) => {
    if (isSubmitting || items.length === 0) return
    setIsSubmitting(true)
    logAddPaymentInfo(
      items.map((item) => ({
        id: item.id,
        title: item.title,
        price: item.price,
        quantity: item.quantity,
      })),
      cartTotal,
      payload.paymentMethod
    )
    try {
      const res = await fetch(
        `/api/orders?locale=${encodeURIComponent(locale)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            items: items.map((item) => ({
              id: item.id,
              quantity: item.quantity,
            })),
            shippingAddress: payload.shippingAddress,
            shippingMethod: payload.shippingMethod,
            paymentMethod: payload.paymentMethod,
            paymentDetails: payload.paymentDetails,
            promoCode: payload.promoCode ?? appliedPromo?.code,
            giftOptions: payload.giftOptions,
          }),
        }
      )
      if (!res.ok) throw new Error('Purchase failed')
      const order: ConfirmedOrder = await res.json()

      logPurchase({
        id: order.orderNumber ?? order.id,
        total: order.totalAmount ?? cartTotal,
        shipping: order.shippingFee,
        items: items.map((item) => ({
          id: item.id,
          title: item.title,
          quantity: item.quantity,
          price: item.price,
        })),
      })

      dispatch(clearCart())
      setIsCheckingOut(false)
      setConfirmedOrder(order)
      success(t('checkout.success'))
    } catch {
      toastError(t('checkout.error'))
    } finally {
      setIsSubmitting(false)
    }
  }

  if (!hasMounted || isLoading) {
    return (
      <div
        className="max-w-6xl mx-auto px-4 py-8 sm:px-6 lg:px-8"
        aria-busy="true"
        aria-label={t('common.loading')}
      >
        <div className="h-4 w-28 rounded bg-stone-200 dark:bg-stone-800 animate-pulse mb-5" />
        <div className="h-9 w-40 rounded bg-stone-200 dark:bg-stone-800 animate-pulse mb-8" />
        <div className="lg:grid lg:grid-cols-12 lg:gap-10 items-start">
          <div className="lg:col-span-8 space-y-4 rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#201d1a] p-6">
            <div className="h-20 rounded bg-stone-100 dark:bg-stone-800 animate-pulse" />
            <div className="h-20 rounded bg-stone-100 dark:bg-stone-800 animate-pulse" />
          </div>
          <div className="mt-8 lg:mt-0 lg:col-span-4 h-56 rounded-lg border border-stone-200 dark:border-stone-800 bg-stone-100 dark:bg-[#201d1a] animate-pulse" />
        </div>
      </div>
    )
  }
  if (error)
    return <p className="p-8 text-center text-red-600">{t('common.error')}</p>

  if (confirmedOrder) {
    return (
      <div className="max-w-2xl mx-auto p-6 sm:p-8">
        <section
          aria-live="polite"
          className="rounded-lg border border-green-200 dark:border-green-800 bg-green-50/70 dark:bg-green-950/40 p-6 sm:p-8 shadow-sm space-y-5"
        >
          <div className="text-center">
            <h1 className="text-2xl font-serif font-semibold text-gray-900 dark:text-stone-100 mb-2">
              {t('checkout.confirmation.title')}
            </h1>
            <p className="text-sm text-gray-700 dark:text-stone-300">
              {t('checkout.confirmation.demoNotice')}
            </p>
          </div>

          <dl className="grid grid-cols-[auto,1fr] gap-x-6 gap-y-2.5 text-left text-sm bg-white/90 dark:bg-[#1f1c19] rounded-md border border-green-100 dark:border-green-900 px-5 py-4">
            <dt className="font-medium text-gray-600 dark:text-stone-400">
              {t('checkout.confirmation.orderId')}
            </dt>
            <dd className="font-mono text-gray-900 dark:text-stone-100">
              {confirmedOrder.orderNumber ?? confirmedOrder.id}
            </dd>
            {confirmedOrder.payment?.maskedDetails && (
              <>
                <dt className="font-medium text-gray-600 dark:text-stone-400">
                  {t('checkout.confirmation.paymentMethod')}
                </dt>
                <dd className="text-gray-900 dark:text-stone-100">
                  {confirmedOrder.payment.maskedDetails}
                </dd>
              </>
            )}
            {confirmedOrder.payment?.transactionId && (
              <>
                <dt className="font-medium text-gray-600 dark:text-stone-400">
                  {t('checkout.confirmation.transactionId')}
                </dt>
                <dd className="font-mono text-xs text-gray-900 dark:text-stone-100 break-all">
                  {confirmedOrder.payment.transactionId}
                </dd>
              </>
            )}
            {confirmedOrder.shippingAddress && (
              <>
                <dt className="font-medium text-gray-600 dark:text-stone-400">
                  {t('checkout.confirmation.shippingTo')}
                </dt>
                <dd className="text-gray-900 dark:text-stone-100">
                  {confirmedOrder.shippingAddress.fullName}, 〒
                  {confirmedOrder.shippingAddress.postalCode}{' '}
                  {confirmedOrder.shippingAddress.prefecture}{' '}
                  {confirmedOrder.shippingAddress.city}{' '}
                  {confirmedOrder.shippingAddress.street}
                </dd>
              </>
            )}
            {typeof confirmedOrder.subtotal === 'number' && (
              <>
                <dt className="font-medium text-gray-600 dark:text-stone-400">
                  {t('checkout.confirmation.subtotal')}
                </dt>
                <dd className="tabular-nums text-gray-900 dark:text-stone-100">
                  {formatYen(confirmedOrder.subtotal)}
                </dd>
              </>
            )}
            {typeof confirmedOrder.shippingFee === 'number' && (
              <>
                <dt className="font-medium text-gray-600 dark:text-stone-400">
                  {t('checkout.confirmation.shippingFee')}
                </dt>
                <dd className="tabular-nums text-gray-900 dark:text-stone-100">
                  {confirmedOrder.shippingFee === 0
                    ? t('checkout.delivery.free')
                    : formatYen(confirmedOrder.shippingFee)}
                </dd>
              </>
            )}
            <dt className="font-semibold text-gray-900 dark:text-stone-100 pt-1 border-t border-stone-200 dark:border-stone-800">
              {t('checkout.confirmation.total')}
            </dt>
            <dd className="font-semibold text-gray-900 dark:text-stone-100 tabular-nums pt-1 border-t border-stone-200 dark:border-stone-800">
              {formatYen(confirmedOrder.totalAmount)}
            </dd>
          </dl>

          {confirmedOrder.payment?.instructions &&
            confirmedOrder.payment.instructions.length > 0 && (
              <div className="rounded-md border border-amber-200 dark:border-amber-800 bg-amber-50/80 dark:bg-amber-950/40 px-4 py-3 text-xs text-amber-900 dark:text-amber-200 space-y-1">
                <p className="font-semibold">
                  {t('checkout.confirmation.instructions')}
                </p>
                {confirmedOrder.payment.instructions.map((line, idx) => (
                  <p key={idx} className="font-mono">
                    {line}
                  </p>
                ))}
              </div>
            )}

          {confirmedOrder.items && confirmedOrder.items.length > 0 && (
            <div className="rounded-md bg-white/90 dark:bg-[#1f1c19] border border-green-100 dark:border-green-900 px-5 py-3 text-sm">
              <p className="font-medium text-gray-700 dark:text-stone-300 mb-2">
                {t('checkout.confirmation.items')}
              </p>
              <ul className="space-y-1.5">
                {confirmedOrder.items.map((item) => (
                  <li
                    key={item.productId}
                    className="flex justify-between gap-2 text-gray-800 dark:text-stone-200"
                  >
                    <span>
                      {item.title} × {item.quantity}
                    </span>
                    <span className="tabular-nums">
                      {formatYen(item.unitPrice * item.quantity)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex flex-wrap justify-center gap-3">
            <IntentLink
              href={`/${locale}/orders`}
              className={buttonStyles({ variant: 'secondary' })}
            >
              {t('checkout.history.viewOrders')}
            </IntentLink>
            <IntentLink
              href={`/${locale}/products`}
              className={buttonStyles({ variant: 'primary' })}
            >
              {t('cart.continueShopping')}
            </IntentLink>
          </div>
        </section>
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
      <Breadcrumb
        items={[
          { label: t('product.home'), href: `/${locale}` },
          { label: t('cart.title') },
        ]}
        className="mb-5"
      />
      <h1 className="text-3xl font-serif font-semibold text-stone-900 dark:text-stone-100 mb-8">
        {t('cart.title')}
      </h1>
      {items.length > 0 ? (
        <div className="lg:grid lg:grid-cols-12 lg:gap-10 items-start">
          <div className="lg:col-span-8">
            {isCheckingOut && user ? (
              <CheckoutForm
                subtotal={cartTotal}
                discountAmount={effectiveDiscount}
                promoCode={appliedPromo?.code}
                defaultEmail={user.email ?? ''}
                userProfile={userProfile}
                isSubmitting={isSubmitting}
                onBack={() => setIsCheckingOut(false)}
                onSubmit={handlePurchase}
              />
            ) : (
              <ul className="divide-y divide-stone-200 dark:divide-stone-800 border-t border-b border-stone-200 dark:border-stone-800 bg-white dark:bg-[#201d1a] rounded-lg px-4 sm:px-6">
                {items.map((item) => (
                  <li
                    key={item.id}
                    className="py-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <Link
                        href={`/${locale}/products/${item.id}`}
                        className="shrink-0"
                        aria-label={item.title}
                      >
                        {item.image ? (
                          <div className="w-20 h-20 relative overflow-hidden rounded-md bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700">
                            <SmartImage
                              src={toR2ThumbUrl(item.image)}
                              alt={item.title}
                              fill
                              sizes="80px"
                              className="object-cover"
                            />
                          </div>
                        ) : (
                          <div
                            className="w-20 h-20 rounded-md bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 flex items-center justify-center text-xs text-stone-400 dark:text-stone-500"
                            aria-label={t('cart.noImage')}
                          >
                            {t('cart.noImage')}
                          </div>
                        )}
                      </Link>
                      <div className="min-w-0">
                        <Link
                          href={`/${locale}/products/${item.id}`}
                          className="font-serif font-medium text-stone-900 dark:text-stone-100 hover:text-[#9A4D2A] dark:hover:text-[#d47b52] transition-colors break-words"
                        >
                          {item.title}
                        </Link>
                        <p className="text-sm text-stone-600 dark:text-stone-400 tabular-nums mt-0.5">
                          {t('cart.unitPrice')}: {formatYen(item.price)}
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
                          className="inline-flex items-center justify-center min-w-10 min-h-10 text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors cursor-pointer"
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
                          className="inline-flex items-center justify-center min-w-10 min-h-10 text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                        >
                          +
                        </button>
                      </div>

                      <span className="text-sm font-medium text-stone-900 dark:text-stone-100 min-w-[6rem] text-right tabular-nums">
                        {t('cart.lineTotal')}:{' '}
                        {formatYen(item.price * item.quantity)}
                      </span>

                      <button
                        type="button"
                        onClick={() => {
                          logRemoveFromCart(
                            {
                              id: item.id,
                              title: item.title,
                              price: item.price,
                            },
                            item.quantity
                          )
                          dispatch(removeFromCart(item.id))
                        }}
                        className="inline-flex items-center min-h-10 px-2.5 -mx-2.5 rounded-md text-xs font-medium text-stone-500 dark:text-stone-400 hover:text-red-700 dark:hover:text-red-400 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors cursor-pointer"
                      >
                        {t('cart.remove')}
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <aside className="mt-8 lg:mt-0 lg:col-span-4 lg:sticky lg:top-24 rounded-lg border border-stone-200 dark:border-stone-800 bg-stone-100 dark:bg-[#201d1a] p-6 space-y-5">
            <h2 className="text-lg font-serif font-semibold text-stone-900 dark:text-stone-100">
              {t('cart.orderSummary')}
            </h2>

            <dl className="space-y-3 text-sm border-y border-stone-200 dark:border-stone-800 py-4">
              <div className="flex justify-between text-stone-600 dark:text-stone-400">
                <dt>{t('cart.quantity')}</dt>
                <dd className="tabular-nums">{cartCount}</dd>
              </div>
              {effectiveDiscount > 0 && appliedPromo ? (
                <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                  <dt>
                    {t('checkout.promo.discountLabel')} ({appliedPromo.code})
                  </dt>
                  <dd className="tabular-nums">
                    −{formatYen(effectiveDiscount)}
                  </dd>
                </div>
              ) : null}
              <div className="flex justify-between text-base font-semibold text-stone-900 dark:text-stone-100">
                <dt>{t('cart.total')}</dt>
                <dd className="tabular-nums flex items-baseline gap-1.5">
                  <span>{formatYen(discountedCartTotal)}</span>
                  <ApproxPrice
                    amountYen={discountedCartTotal}
                    locale={locale}
                  />
                </dd>
              </div>
            </dl>

            {appliedPromo ? (
              <div className="flex items-center justify-between gap-2 rounded-md border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 px-3 py-2 text-xs">
                <span className="font-mono font-semibold text-emerald-800 dark:text-emerald-300">
                  {appliedPromo.code}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setAppliedPromo(null)
                    setPromoError(null)
                  }}
                  className="font-medium text-stone-600 dark:text-stone-300 hover:underline cursor-pointer"
                >
                  {t('checkout.promo.remove')}
                </button>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  void handleApplyPromo(e)
                }}
                className="space-y-1.5"
              >
                <label
                  htmlFor="cart-promo-input"
                  className="block text-xs font-medium text-stone-700 dark:text-stone-300"
                >
                  {t('checkout.promo.label')}
                </label>
                <div className="flex gap-2">
                  <input
                    id="cart-promo-input"
                    type="text"
                    value={promoInput}
                    onChange={(e) => {
                      setPromoInput(e.target.value)
                      if (promoError) setPromoError(null)
                    }}
                    placeholder={t('checkout.promo.placeholder')}
                    className="flex-1 min-w-0 h-10 px-3 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#161412] text-sm text-stone-900 dark:text-stone-100 placeholder:text-stone-400 dark:placeholder:text-stone-500 focus:outline-none focus:ring-2 focus:ring-stone-900 dark:focus:ring-stone-300"
                  />
                  <Button
                    type="submit"
                    variant="secondary"
                    disabled={isApplyingPromo || !promoInput.trim()}
                    className="h-10 px-3.5 text-xs shrink-0"
                  >
                    {isApplyingPromo
                      ? t('checkout.promo.applying')
                      : t('checkout.promo.apply')}
                  </Button>
                </div>
                {promoError ? (
                  <p
                    role="alert"
                    className="text-xs text-red-700 dark:text-red-400"
                  >
                    {promoError}
                  </p>
                ) : null}
              </form>
            )}

            <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
              {t('cart.shippingNote')}
            </p>

            {user ? (
              isCheckingOut ? null : (
                <Button
                  variant="primary"
                  className="w-full"
                  onClick={() => {
                    logBeginCheckout(
                      items.map((item) => ({
                        id: item.id,
                        title: item.title,
                        price: item.price,
                        quantity: item.quantity,
                      })),
                      cartTotal
                    )
                    setIsCheckingOut(true)
                  }}
                >
                  {t('checkout.button')}
                </Button>
              )
            ) : (
              <div className="space-y-3">
                <p className="text-xs text-stone-600 dark:text-stone-400">
                  {t('checkout.loginRequired')}
                </p>
                <IntentLink
                  href={`/${locale}/login?callback=${encodeURIComponent(
                    `/${locale}/cart`
                  )}`}
                  className={buttonStyles({
                    variant: 'primary',
                    className: 'w-full',
                  })}
                >
                  {t('common.login.title')}
                </IntentLink>
              </div>
            )}
          </aside>
        </div>
      ) : (
        <section
          className="flex flex-col items-center justify-center px-6 py-16 sm:py-20 rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#201d1a] text-center"
          aria-live="polite"
        >
          <div className="h-12 w-12 rounded-full bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 flex items-center justify-center text-[#9A4D2A] dark:text-[#d47b52] mb-4">
            <svg
              className="h-6 w-6"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
              <path d="M3 6h18" />
              <path d="M16 10a4 4 0 0 1-8 0" />
            </svg>
          </div>
          <p className="text-xl font-serif font-semibold text-stone-900 dark:text-stone-100 mb-2">
            {t('cart.empty')}
          </p>
          <p className="text-sm text-stone-600 dark:text-stone-400 max-w-md mb-6 leading-relaxed">
            {t('cart.shippingNote')}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <IntentLink
              href={`/${locale}/products`}
              className={buttonStyles({
                variant: 'primary',
                className: 'min-h-11 px-6',
              })}
            >
              {t('cart.continueShopping')}
            </IntentLink>
            <IntentLink
              href={`/${locale}/potters`}
              className={buttonStyles({
                variant: 'secondary',
                className: 'min-h-11 px-6',
              })}
            >
              {t('potters.title')}
            </IntentLink>
          </div>
        </section>
      )}
    </div>
  )
}
