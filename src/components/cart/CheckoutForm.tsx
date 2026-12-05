'use client'

import { FormEvent, useCallback, useEffect, useRef, useState } from 'react'
import { useTranslations } from 'next-intl'
import Button from '@/components/ui/Button'
import { formatYen } from '@/utils/format'
import StripePaymentSection, {
  type ConfirmStripeHandler,
} from '@/components/cart/StripePaymentSection'
import {
  calculateGiftFee,
  calculateShippingFee,
  FREE_STANDARD_SHIPPING_THRESHOLD_YEN,
  GIFT_WRAP_FEE_YEN,
  SHIPPING_RATES_YEN,
  TOMOBAKO_FEE_YEN,
  type GiftOptionsInput,
} from '@/lib/payments/config'
import type {
  KonbiniStoreId,
  PaymentDetailsInput,
  PaymentMethodId,
  ShippingAddress,
  ShippingMethodId,
} from '@/lib/payments/types'
import type { UserProfile } from '@/types/user'

export interface CheckoutSubmitPayload {
  shippingAddress: ShippingAddress
  shippingMethod: ShippingMethodId
  paymentMethod: PaymentMethodId
  paymentDetails?: PaymentDetailsInput
  stripePaymentIntentId?: string
  promoCode?: string
  giftOptions?: GiftOptionsInput
}

interface CheckoutFormProps {
  subtotal: number
  items?: { id: number; quantity: number }[]
  locale?: string
  discountAmount?: number
  promoCode?: string
  defaultEmail: string
  userProfile: UserProfile | null
  isSubmitting: boolean
  onBack: () => void
  onSubmit: (payload: CheckoutSubmitPayload) => Promise<void>
}

function detectCardBrand(
  digits: string
): 'visa' | 'mastercard' | 'amex' | 'jcb' | 'card' {
  if (digits.startsWith('4')) return 'visa'
  if (/^(5[1-5]|2[2-7])/.test(digits)) return 'mastercard'
  if (/^3[47]/.test(digits)) return 'amex'
  if (/^35/.test(digits)) return 'jcb'
  return 'card'
}

function formatCardDigits(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 16)
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ')
}

function formatExpiry(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 4)
  if (digits.length <= 2) return digits
  return `${digits.slice(0, 2)}/${digits.slice(2)}`
}

export default function CheckoutForm({
  subtotal,
  items = [],
  locale = 'en',
  discountAmount = 0,
  promoCode,
  defaultEmail,
  userProfile,
  isSubmitting,
  onBack,
  onSubmit,
}: CheckoutFormProps) {
  const t = useTranslations('checkout')

  const [shippingAddress, setShippingAddress] = useState<ShippingAddress>(
    () => ({
      fullName: userProfile
        ? `${userProfile.firstName} ${userProfile.lastName}`.trim()
        : '',
      phone: userProfile?.phone ?? '',
      postalCode: userProfile?.zip ?? '',
      prefecture: userProfile?.pref ?? '',
      city: userProfile?.city ?? '',
      street: userProfile?.street ?? '',
      notes: '',
    })
  )

  const [shippingMethod, setShippingMethod] =
    useState<ShippingMethodId>('standard')
  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethodId>('stripe_card')

  const [cardholderName, setCardholderName] = useState(
    userProfile ? `${userProfile.firstName} ${userProfile.lastName}`.trim() : ''
  )
  const [cardNumber, setCardNumber] = useState('')
  const [cardExpiry, setCardExpiry] = useState('')
  const [cardCvc, setCardCvc] = useState('')
  const [paypayPhone, setPaypayPhone] = useState(userProfile?.phone ?? '')
  const [konbiniStore, setKonbiniStore] =
    useState<KonbiniStoreId>('seven_eleven')
  const [paypalEmail, setPaypalEmail] = useState(defaultEmail)
  const [giftWrap, setGiftWrap] = useState(false)
  const [tomobako, setTomobako] = useState(false)
  const [giftMessage, setGiftMessage] = useState('')
  const [formError, setFormError] = useState<string | null>(null)
  const [stripeClientSecret, setStripeClientSecret] = useState<string | null>(
    null
  )
  const [stripeConfirming, setStripeConfirming] = useState(false)
  const confirmStripeRef = useRef<ConfirmStripeHandler | null>(null)
  const registerStripeConfirm = useCallback(
    (fn: ConfirmStripeHandler | null) => {
      confirmStripeRef.current = fn
    },
    []
  )

  const hasStripePublishableKey = Boolean(
    process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
  )

  useEffect(() => {
    if (
      !hasStripePublishableKey ||
      paymentMethod !== 'stripe_card' ||
      items.length === 0
    ) {
      setStripeClientSecret(null)
      return
    }
    let cancelled = false
    fetch(`/api/payments/create-intent?locale=${encodeURIComponent(locale)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items,
        shippingMethod,
        promoCode,
        giftOptions: { giftWrap, tomobako },
      }),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { mode?: string; clientSecret?: string | null } | null) => {
        if (cancelled) return
        if (data?.mode === 'live' && data.clientSecret) {
          setStripeClientSecret(data.clientSecret)
        } else {
          setStripeClientSecret(null)
        }
      })
      .catch(() => {
        if (!cancelled) setStripeClientSecret(null)
      })
    return () => {
      cancelled = true
    }
  }, [
    hasStripePublishableKey,
    paymentMethod,
    items,
    locale,
    shippingMethod,
    promoCode,
    giftWrap,
    tomobako,
  ])

  const shippingFee = calculateShippingFee(subtotal, shippingMethod)
  const giftFee = calculateGiftFee({ giftWrap, tomobako })
  const effectiveDiscount = Math.min(subtotal, Math.max(0, discountAmount))
  const totalAmount = Math.max(
    0,
    subtotal - effectiveDiscount + shippingFee + giftFee
  )

  const inputClass =
    'w-full px-3 py-2 border border-stone-300 dark:border-stone-700 rounded-md bg-white dark:bg-[#161412] text-stone-900 dark:text-stone-100 placeholder:text-stone-400 dark:placeholder:text-stone-500 text-sm focus:outline-none focus:ring-2 focus:ring-stone-900 dark:focus:ring-stone-300'

  const labelClass =
    'block text-xs font-medium text-stone-700 dark:text-stone-300 mb-1'

  const handleFormSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setFormError(null)

    if (
      !shippingAddress.fullName.trim() ||
      !shippingAddress.phone.trim() ||
      !shippingAddress.postalCode.trim() ||
      !shippingAddress.prefecture.trim() ||
      !shippingAddress.city.trim() ||
      !shippingAddress.street.trim()
    ) {
      setFormError(t('shipping.requiredError'))
      return
    }

    let paymentDetails: PaymentDetailsInput | undefined
    let stripePaymentIntentId: string | undefined
    if (paymentMethod === 'stripe_card') {
      if (stripeClientSecret && confirmStripeRef.current) {
        setStripeConfirming(true)
        const confirmed = await confirmStripeRef.current()
        setStripeConfirming(false)
        if (confirmed.error) {
          setFormError(confirmed.error)
          return
        }
        stripePaymentIntentId = confirmed.paymentIntentId
      } else {
        const digits = cardNumber.replace(/\D/g, '')
        if (
          !cardholderName.trim() ||
          digits.length < 12 ||
          !/^\d{2}\/\d{2}$/.test(cardExpiry) ||
          !/^\d{3,4}$/.test(cardCvc.trim())
        ) {
          setFormError(t('payment.cardValidationError'))
          return
        }
        paymentDetails = {
          cardBrand: detectCardBrand(digits),
          cardLast4: digits.slice(-4),
          cardExpiry,
          cardholderName: cardholderName.trim(),
        }
      }
    } else if (paymentMethod === 'paypay') {
      paymentDetails = { paypayPhone: paypayPhone.trim() || undefined }
    } else if (paymentMethod === 'konbini') {
      paymentDetails = { konbiniStore }
    } else if (paymentMethod === 'paypal') {
      paymentDetails = { paypalEmail: paypalEmail.trim() || defaultEmail }
    }

    await onSubmit({
      shippingAddress: {
        ...shippingAddress,
        fullName: shippingAddress.fullName.trim(),
        phone: shippingAddress.phone.trim(),
        postalCode: shippingAddress.postalCode.trim(),
        prefecture: shippingAddress.prefecture.trim(),
        city: shippingAddress.city.trim(),
        street: shippingAddress.street.trim(),
        notes: shippingAddress.notes?.trim() || undefined,
      },
      shippingMethod,
      paymentMethod,
      paymentDetails,
      stripePaymentIntentId,
      promoCode,
      giftOptions:
        giftWrap || tomobako || giftMessage.trim()
          ? {
              giftWrap,
              tomobako,
              giftMessage: giftMessage.trim() || undefined,
            }
          : undefined,
    })
  }

  const paymentOptions: {
    id: PaymentMethodId
    label: string
    desc: string
    badge: string
  }[] = [
    {
      id: 'stripe_card',
      label: t('payment.stripeCard'),
      desc: t('payment.stripeCardDesc'),
      badge: 'Stripe',
    },
    {
      id: 'paypay',
      label: t('payment.paypay'),
      desc: t('payment.paypayDesc'),
      badge: 'PayPay',
    },
    {
      id: 'apple_pay',
      label: t('payment.applePay'),
      desc: t('payment.applePayDesc'),
      badge: 'Express',
    },
    {
      id: 'konbini',
      label: t('payment.konbini'),
      desc: t('payment.konbiniDesc'),
      badge: 'Konbini',
    },
    {
      id: 'paypal',
      label: t('payment.paypal'),
      desc: t('payment.paypalDesc'),
      badge: 'PayPal',
    },
    {
      id: 'bank_transfer',
      label: t('payment.bankTransfer'),
      desc: t('payment.bankTransferDesc'),
      badge: 'Furikomi',
    },
  ]

  const cardBrand = detectCardBrand(cardNumber.replace(/\D/g, ''))

  return (
    <form
      onSubmit={(e) => {
        void handleFormSubmit(e)
      }}
      noValidate
      className="space-y-6"
    >
      {/* Shipping Address */}
      <section className="rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#201d1a] p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-serif font-semibold text-stone-900 dark:text-stone-100">
            1. {t('shipping.title')}
          </h2>
          <button
            type="button"
            onClick={onBack}
            className="text-xs font-medium text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 hover:underline cursor-pointer"
          >
            {t('backToCart')}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label htmlFor="chk-fullname" className={labelClass}>
              {t('shipping.fullName')} *
            </label>
            <input
              id="chk-fullname"
              type="text"
              required
              value={shippingAddress.fullName}
              onChange={(e) =>
                setShippingAddress((p) => ({ ...p, fullName: e.target.value }))
              }
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="chk-phone" className={labelClass}>
              {t('shipping.phone')} *
            </label>
            <input
              id="chk-phone"
              type="tel"
              required
              value={shippingAddress.phone}
              onChange={(e) =>
                setShippingAddress((p) => ({ ...p, phone: e.target.value }))
              }
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="chk-zip" className={labelClass}>
              {t('shipping.postalCode')} *
            </label>
            <input
              id="chk-zip"
              type="text"
              required
              value={shippingAddress.postalCode}
              onChange={(e) =>
                setShippingAddress((p) => ({
                  ...p,
                  postalCode: e.target.value,
                }))
              }
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="chk-pref" className={labelClass}>
              {t('shipping.prefecture')} *
            </label>
            <input
              id="chk-pref"
              type="text"
              required
              value={shippingAddress.prefecture}
              onChange={(e) =>
                setShippingAddress((p) => ({
                  ...p,
                  prefecture: e.target.value,
                }))
              }
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="chk-city" className={labelClass}>
              {t('shipping.city')} *
            </label>
            <input
              id="chk-city"
              type="text"
              required
              value={shippingAddress.city}
              onChange={(e) =>
                setShippingAddress((p) => ({ ...p, city: e.target.value }))
              }
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="chk-street" className={labelClass}>
              {t('shipping.street')} *
            </label>
            <input
              id="chk-street"
              type="text"
              required
              value={shippingAddress.street}
              onChange={(e) =>
                setShippingAddress((p) => ({ ...p, street: e.target.value }))
              }
              className={inputClass}
            />
          </div>
        </div>
        <div>
          <label htmlFor="chk-notes" className={labelClass}>
            {t('shipping.notes')}
          </label>
          <input
            id="chk-notes"
            type="text"
            value={shippingAddress.notes ?? ''}
            onChange={(e) =>
              setShippingAddress((p) => ({ ...p, notes: e.target.value }))
            }
            placeholder={t('shipping.notesPlaceholder')}
            className={inputClass}
          />
        </div>
      </section>

      {/* Delivery Method */}
      <section className="rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#201d1a] p-5 sm:p-6 space-y-3">
        <h2 className="text-lg font-serif font-semibold text-stone-900 dark:text-stone-100">
          2. {t('delivery.title')}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {(['standard', 'express'] as const).map((method) => {
            const fee = calculateShippingFee(subtotal, method)
            const selected = shippingMethod === method
            return (
              <label
                key={method}
                className={`flex items-start justify-between gap-3 rounded-md border p-3.5 cursor-pointer transition-colors ${
                  selected
                    ? 'border-[#9A4D2A] dark:border-[#d47b52] bg-stone-50 dark:bg-[#2a2521]'
                    : 'border-stone-200 dark:border-stone-800 hover:border-stone-300 dark:hover:border-stone-700'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <input
                    type="radio"
                    name="shippingMethod"
                    checked={selected}
                    onChange={() => setShippingMethod(method)}
                    className="mt-1"
                  />
                  <div>
                    <div className="text-sm font-medium text-stone-900 dark:text-stone-100">
                      {t(`delivery.${method}`)}
                    </div>
                    <div className="text-xs text-stone-500 dark:text-stone-400">
                      {t(`delivery.${method}Desc`)}
                    </div>
                  </div>
                </div>
                <span className="text-sm font-medium text-stone-900 dark:text-stone-100 tabular-nums shrink-0">
                  {fee === 0
                    ? t('delivery.free')
                    : formatYen(SHIPPING_RATES_YEN[method])}
                </span>
              </label>
            )
          })}
        </div>
        {subtotal < FREE_STANDARD_SHIPPING_THRESHOLD_YEN &&
          shippingMethod === 'standard' && (
            <p className="text-xs text-stone-500 dark:text-stone-400">
              {t('delivery.standardDesc')}
            </p>
          )}
      </section>

      {/* Gift & Packaging */}
      <section className="rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#201d1a] p-5 sm:p-6 space-y-3">
        <h3 className="text-lg font-serif font-semibold text-stone-900 dark:text-stone-100">
          {t('gift.sectionTitle')}
        </h3>
        <div className="space-y-2.5">
          <label className="flex items-start justify-between gap-3 rounded-md border border-stone-200 dark:border-stone-800 p-3.5 cursor-pointer hover:border-stone-300 dark:hover:border-stone-700 transition-colors">
            <div className="flex items-start gap-2.5">
              <input
                type="checkbox"
                checked={giftWrap}
                onChange={(e) => setGiftWrap(e.target.checked)}
                className="mt-1"
              />
              <div>
                <div className="text-sm font-medium text-stone-900 dark:text-stone-100">
                  {t('gift.giftWrap')}
                </div>
                <div className="text-xs text-stone-500 dark:text-stone-400">
                  {t('gift.giftWrapDesc')}
                </div>
              </div>
            </div>
            <span className="text-sm font-medium text-stone-900 dark:text-stone-100 tabular-nums shrink-0">
              +{formatYen(GIFT_WRAP_FEE_YEN)}
            </span>
          </label>

          <label className="flex items-start justify-between gap-3 rounded-md border border-stone-200 dark:border-stone-800 p-3.5 cursor-pointer hover:border-stone-300 dark:hover:border-stone-700 transition-colors">
            <div className="flex items-start gap-2.5">
              <input
                type="checkbox"
                checked={tomobako}
                onChange={(e) => setTomobako(e.target.checked)}
                className="mt-1"
              />
              <div>
                <div className="text-sm font-medium text-stone-900 dark:text-stone-100">
                  {t('gift.tomobako')}
                </div>
                <div className="text-xs text-stone-500 dark:text-stone-400">
                  {t('gift.tomobakoDesc')}
                </div>
              </div>
            </div>
            <span className="text-sm font-medium text-stone-900 dark:text-stone-100 tabular-nums shrink-0">
              +{formatYen(TOMOBAKO_FEE_YEN)}
            </span>
          </label>
        </div>

        {(giftWrap || tomobako) && (
          <div>
            <label htmlFor="chk-giftmsg" className={labelClass}>
              {t('gift.messageLabel')}
            </label>
            <textarea
              id="chk-giftmsg"
              rows={2}
              maxLength={200}
              value={giftMessage}
              onChange={(e) => setGiftMessage(e.target.value)}
              placeholder={t('gift.messagePlaceholder')}
              className={inputClass}
            />
          </div>
        )}
      </section>

      {/* Payment Method */}
      <section className="rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#201d1a] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-serif font-semibold text-stone-900 dark:text-stone-100">
            3. {t('payment.title')}
          </h2>
          <span className="inline-flex items-center rounded-full bg-amber-100/80 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800/60 px-2.5 py-0.5 text-xs font-medium text-amber-900 dark:text-amber-300">
            {t('demoBadge')}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {paymentOptions.map((opt) => {
            const selected = paymentMethod === opt.id
            return (
              <label
                key={opt.id}
                className={`flex items-start justify-between gap-2 rounded-md border p-3 cursor-pointer transition-colors ${
                  selected
                    ? 'border-[#9A4D2A] dark:border-[#d47b52] bg-stone-50 dark:bg-[#2a2521]'
                    : 'border-stone-200 dark:border-stone-800 hover:border-stone-300 dark:hover:border-stone-700'
                }`}
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <input
                    type="radio"
                    name="paymentMethod"
                    value={opt.id}
                    checked={selected}
                    onChange={() => {
                      setPaymentMethod(opt.id)
                      setFormError(null)
                    }}
                    className="mt-1 shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-stone-900 dark:text-stone-100">
                      {opt.label}
                    </div>
                    <div className="text-xs text-stone-500 dark:text-stone-400">
                      {opt.desc}
                    </div>
                  </div>
                </div>
                <span className="shrink-0 rounded bg-stone-100 dark:bg-stone-800 px-2 py-0.5 text-[11px] font-medium text-stone-700 dark:text-stone-300">
                  {opt.badge}
                </span>
              </label>
            )
          })}
        </div>

        {/* Method-specific panel */}
        {paymentMethod === 'stripe_card' &&
          (stripeClientSecret ? (
            <StripePaymentSection
              clientSecret={stripeClientSecret}
              onRegisterConfirm={registerStripeConfirm}
            />
          ) : (
            <div className="rounded-md border border-stone-200 dark:border-stone-800 bg-stone-50/70 dark:bg-[#1a1714] p-4 space-y-3">
              <div>
                <label htmlFor="chk-cardholder" className={labelClass}>
                  {t('payment.cardholderName')} *
                </label>
                <input
                  id="chk-cardholder"
                  type="text"
                  autoComplete="cc-name"
                  value={cardholderName}
                  onChange={(e) => setCardholderName(e.target.value)}
                  placeholder="AIKO TANAKA"
                  className={inputClass}
                />
              </div>
              <div>
                <div className="flex items-center justify-between">
                  <label htmlFor="chk-cardnum" className={labelClass}>
                    {t('payment.cardNumber')} *
                  </label>
                  {cardNumber.trim() ? (
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                      {cardBrand}
                    </span>
                  ) : null}
                </div>
                <input
                  id="chk-cardnum"
                  type="text"
                  inputMode="numeric"
                  autoComplete="cc-number"
                  value={cardNumber}
                  onChange={(e) =>
                    setCardNumber(formatCardDigits(e.target.value))
                  }
                  placeholder="4242 4242 4242 4242"
                  className={`${inputClass} font-mono`}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="chk-expiry" className={labelClass}>
                    {t('payment.cardExpiry')} *
                  </label>
                  <input
                    id="chk-expiry"
                    type="text"
                    inputMode="numeric"
                    autoComplete="cc-exp"
                    value={cardExpiry}
                    onChange={(e) =>
                      setCardExpiry(formatExpiry(e.target.value))
                    }
                    placeholder="12/28"
                    className={`${inputClass} font-mono`}
                  />
                </div>
                <div>
                  <label htmlFor="chk-cvc" className={labelClass}>
                    {t('payment.cardCvc')} *
                  </label>
                  <input
                    id="chk-cvc"
                    type="text"
                    inputMode="numeric"
                    autoComplete="cc-csc"
                    maxLength={4}
                    value={cardCvc}
                    onChange={(e) =>
                      setCardCvc(e.target.value.replace(/\D/g, '').slice(0, 4))
                    }
                    placeholder="424"
                    className={`${inputClass} font-mono`}
                  />
                </div>
              </div>
            </div>
          ))}

        {paymentMethod === 'paypay' && (
          <div className="rounded-md border border-stone-200 dark:border-stone-800 bg-stone-50/70 dark:bg-[#1a1714] p-4 space-y-2.5">
            <label htmlFor="chk-paypay" className={labelClass}>
              {t('payment.paypayPhone')}
            </label>
            <input
              id="chk-paypay"
              type="tel"
              value={paypayPhone}
              onChange={(e) => setPaypayPhone(e.target.value)}
              placeholder={t('payment.paypayPhonePlaceholder')}
              className={inputClass}
            />
            <p className="text-xs text-stone-500 dark:text-stone-400">
              {t('payment.paypayHint')}
            </p>
          </div>
        )}

        {paymentMethod === 'konbini' && (
          <div className="rounded-md border border-stone-200 dark:border-stone-800 bg-stone-50/70 dark:bg-[#1a1714] p-4 space-y-2">
            <label htmlFor="chk-konbini" className={labelClass}>
              {t('payment.konbiniStore')}
            </label>
            <select
              id="chk-konbini"
              value={konbiniStore}
              onChange={(e) =>
                setKonbiniStore(e.target.value as KonbiniStoreId)
              }
              className={inputClass}
            >
              <option value="seven_eleven">
                {t('payment.konbiniStores.seven_eleven')}
              </option>
              <option value="lawson">
                {t('payment.konbiniStores.lawson')}
              </option>
              <option value="familymart">
                {t('payment.konbiniStores.familymart')}
              </option>
              <option value="ministop">
                {t('payment.konbiniStores.ministop')}
              </option>
            </select>
          </div>
        )}

        {paymentMethod === 'paypal' && (
          <div className="rounded-md border border-stone-200 dark:border-stone-800 bg-stone-50/70 dark:bg-[#1a1714] p-4 space-y-2">
            <label htmlFor="chk-paypal" className={labelClass}>
              {t('payment.paypalEmail')}
            </label>
            <input
              id="chk-paypal"
              type="email"
              value={paypalEmail}
              onChange={(e) => setPaypalEmail(e.target.value)}
              className={inputClass}
            />
            <p className="text-xs text-stone-500 dark:text-stone-400">
              {t('payment.paypalHint')}
            </p>
          </div>
        )}

        {paymentMethod === 'apple_pay' && (
          <p className="rounded-md border border-stone-200 dark:border-stone-800 bg-stone-50/70 dark:bg-[#1a1714] p-4 text-xs text-stone-600 dark:text-stone-400">
            {t('payment.applePayHint')}
          </p>
        )}

        {paymentMethod === 'bank_transfer' && (
          <p className="rounded-md border border-stone-200 dark:border-stone-800 bg-stone-50/70 dark:bg-[#1a1714] p-4 text-xs text-stone-600 dark:text-stone-400">
            {t('payment.bankTransferHint')}
          </p>
        )}

        {formError && (
          <p
            role="alert"
            className="text-sm text-red-700 dark:text-red-400 font-medium"
          >
            {formError}
          </p>
        )}

        <div className="border-t border-stone-200 dark:border-stone-800 pt-4 space-y-2 text-sm">
          <div className="flex justify-between text-stone-600 dark:text-stone-400">
            <span>{t('delivery.subtotal')}</span>
            <span className="tabular-nums">{formatYen(subtotal)}</span>
          </div>
          {effectiveDiscount > 0 ? (
            <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
              <span>
                {t('promo.discountLabel')}
                {promoCode ? ` (${promoCode})` : ''}
              </span>
              <span className="tabular-nums">
                −{formatYen(effectiveDiscount)}
              </span>
            </div>
          ) : null}
          <div className="flex justify-between text-stone-600 dark:text-stone-400">
            <span>{t('delivery.shippingFee')}</span>
            <span className="tabular-nums">
              {shippingFee === 0 ? t('delivery.free') : formatYen(shippingFee)}
            </span>
          </div>
          {giftFee > 0 ? (
            <div className="flex justify-between text-stone-600 dark:text-stone-400">
              <span>{t('gift.feeLabel')}</span>
              <span className="tabular-nums">{formatYen(giftFee)}</span>
            </div>
          ) : null}
          <div className="flex justify-between text-base font-semibold text-stone-900 dark:text-stone-100 pt-1">
            <span>{t('confirmation.total')}</span>
            <span className="tabular-nums">{formatYen(totalAmount)}</span>
          </div>
        </div>

        <Button
          type="submit"
          variant="primary"
          className="w-full"
          disabled={isSubmitting || stripeConfirming}
        >
          {isSubmitting || stripeConfirming
            ? t('processing')
            : t('payButton', { amount: formatYen(totalAmount) })}
        </Button>
      </section>
    </form>
  )
}
