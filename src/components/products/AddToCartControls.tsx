'use client'

import { useEffect, useState } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { addToCart, selectCartItems } from '@/store/cartSlice'
import { openCartDrawer } from '@/store/uiSlice'
import Button, { buttonStyles } from '@/components/ui/Button'
import IntentLink from '@/components/ui/IntentLink'
import { useToast } from '@/components/ui/Toast'
import { logAddToCart } from '@/lib/analytics'

export interface AddToCartControlsProps {
  productId: number
  title: string
  price: number
  image: string
  stock?: number
}

export default function AddToCartControls({
  productId,
  title,
  price,
  image,
  stock,
}: AddToCartControlsProps) {
  const t = useTranslations('product')
  const tCart = useTranslations('cart')
  const locale = useLocale()
  const dispatch = useAppDispatch()
  const cartItems = useAppSelector(selectCartItems)
  const { success } = useToast()

  const [hasMounted, setHasMounted] = useState(false)

  useEffect(() => {
    setHasMounted(true)
  }, [])

  const soldOut = stock === 0
  const inCartQty = hasMounted
    ? (cartItems.find((item) => item.id === productId)?.quantity ?? 0)
    : 0
  const remainingStock =
    typeof stock === 'number' && stock > 0 ? Math.max(0, stock - inCartQty) : 10
  const maxReached =
    !soldOut && typeof stock === 'number' && stock > 0 && remainingStock === 0
  const maxQuantity = remainingStock > 0 ? remainingStock : 1
  const [quantity, setQuantity] = useState(1)
  const clampedQuantity = Math.min(quantity, maxQuantity)

  const handleDecrement = () => {
    setQuantity((q) => Math.max(1, Math.min(q, maxQuantity) - 1))
  }

  const handleIncrement = () => {
    setQuantity((q) => Math.min(maxQuantity, q + 1))
  }

  const handleAddToCart = () => {
    if (soldOut || maxReached) return
    dispatch(
      addToCart({
        id: productId,
        title,
        price,
        quantity: clampedQuantity,
        image,
        stock,
      })
    )
    logAddToCart({ id: productId, title, price }, clampedQuantity)
    success(t('addedToCart', { title, quantity: clampedQuantity }))
    dispatch(openCartDrawer())
    setQuantity(1)
  }

  if (maxReached) {
    return (
      <div className="flex-1 flex flex-wrap items-center gap-3 min-w-[240px]">
        <div className="flex-1 h-12 px-4 rounded-md border border-stone-300 dark:border-stone-700 bg-stone-100/80 dark:bg-[#201d1a] flex items-center justify-between gap-3 text-sm">
          <span className="font-medium text-stone-800 dark:text-stone-200 tabular-nums">
            {tCart('title')} ({inCartQty})
          </span>
          <IntentLink
            href={`/${locale}/cart`}
            className={buttonStyles({
              variant: 'primary',
              className: 'h-9 px-3.5 py-1.5 text-xs sm:text-sm shrink-0',
            })}
          >
            {tCart('orderSummary')} →
          </IntentLink>
        </div>
      </div>
    )
  }

  return (
    <div className="flex-1 flex flex-wrap items-stretch gap-3 min-w-[300px]">
      <div
        className="inline-flex h-12 items-center rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#1f1c19]"
        aria-label={t('quantity')}
      >
        <button
          type="button"
          onClick={handleDecrement}
          disabled={soldOut || clampedQuantity <= 1}
          aria-label={t('decreaseQuantity')}
          className="h-full px-3.5 text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors rounded-l-md cursor-pointer"
        >
          −
        </button>
        <span className="px-3.5 text-sm font-medium min-w-[2.5rem] text-center text-stone-900 dark:text-stone-100 tabular-nums">
          {soldOut ? 0 : clampedQuantity}
        </span>
        <button
          type="button"
          onClick={handleIncrement}
          disabled={soldOut || clampedQuantity >= maxQuantity}
          aria-label={t('increaseQuantity')}
          className="h-full px-3.5 text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors rounded-r-md cursor-pointer"
        >
          +
        </button>
      </div>

      <Button
        type="button"
        variant="primary"
        disabled={soldOut}
        onClick={handleAddToCart}
        className="flex-1 min-w-[160px] whitespace-nowrap h-12 px-6 text-sm sm:text-base font-medium gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.75}
          className="w-4 h-4 shrink-0"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M15.75 10.5V6a3.75 3.75 0 10-7.5 0v4.5m11.356-1.993l1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 01-1.12-1.243l1.264-12A1.125 1.125 0 015.513 7.5h12.974c.576 0 1.059.435 1.119 1.007z"
          />
        </svg>
        {soldOut ? t('soldOut') : t('addToCart')}
      </Button>
    </div>
  )
}
