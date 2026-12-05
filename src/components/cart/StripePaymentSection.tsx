'use client'

import { useEffect, useMemo } from 'react'
import {
  Elements,
  PaymentElement,
  useElements,
  useStripe,
} from '@stripe/react-stripe-js'
import { loadStripe, type StripeElementsOptions } from '@stripe/stripe-js'

const publishableKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || ''
const stripePromise = publishableKey ? loadStripe(publishableKey) : null

export type ConfirmStripeHandler = () => Promise<{
  paymentIntentId?: string
  error?: string
}>

function StripeInnerElement({
  onRegisterConfirm,
}: {
  onRegisterConfirm: (fn: ConfirmStripeHandler | null) => void
}) {
  const stripe = useStripe()
  const elements = useElements()

  useEffect(() => {
    const confirm: ConfirmStripeHandler = async () => {
      if (!stripe || !elements) {
        return { error: 'Payment form is still loading. Please try again.' }
      }
      const result = await stripe.confirmPayment({
        elements,
        redirect: 'if_required',
      })
      if (result.error) {
        return { error: result.error.message ?? 'Payment confirmation failed.' }
      }
      return { paymentIntentId: result.paymentIntent?.id }
    }
    onRegisterConfirm(confirm)
    return () => onRegisterConfirm(null)
  }, [stripe, elements, onRegisterConfirm])

  return (
    <div className="rounded-md border border-stone-200 dark:border-stone-800 bg-stone-50/70 dark:bg-[#1a1714] p-4">
      <PaymentElement />
    </div>
  )
}

export default function StripePaymentSection({
  clientSecret,
  onRegisterConfirm,
}: {
  clientSecret: string
  onRegisterConfirm: (fn: ConfirmStripeHandler | null) => void
}) {
  const isDark =
    typeof document !== 'undefined' &&
    document.documentElement.classList.contains('dark')

  const options = useMemo<StripeElementsOptions>(
    () => ({
      clientSecret,
      appearance: {
        theme: isDark ? 'night' : 'stripe',
      },
    }),
    [clientSecret, isDark]
  )

  if (!stripePromise || !clientSecret) return null

  return (
    <Elements stripe={stripePromise} options={options}>
      <StripeInnerElement onRegisterConfirm={onRegisterConfirm} />
    </Elements>
  )
}
