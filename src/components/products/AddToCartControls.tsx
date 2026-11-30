'use client'

import { useEffect, useState } from 'react'
import { useTranslations } from 'next-intl'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { addToCart, selectCartItems } from '@/store/cartSlice'
import Button from '@/components/ui/Button'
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
    setQuantity(1)
  }

  return (
    <div className="mb-4 flex flex-wrap items-center gap-3">
      <div
        className="inline-flex items-center rounded border border-gray-300 dark:border-stone-700 bg-white dark:bg-[#1f1c19]"
        aria-label={t('quantity')}
      >
        <button
          type="button"
          onClick={handleDecrement}
          disabled={soldOut || maxReached || clampedQuantity <= 1}
          aria-label={t('decreaseQuantity')}
          className="px-3 py-2 text-gray-700 dark:text-stone-200 hover:bg-gray-100 dark:hover:bg-stone-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          −
        </button>
        <span className="px-3 py-2 text-sm font-medium min-w-[2.25rem] text-center text-stone-900 dark:text-stone-100">
          {soldOut || maxReached ? 0 : clampedQuantity}
        </span>
        <button
          type="button"
          onClick={handleIncrement}
          disabled={soldOut || maxReached || clampedQuantity >= maxQuantity}
          aria-label={t('increaseQuantity')}
          className="px-3 py-2 text-gray-700 dark:text-stone-200 hover:bg-gray-100 dark:hover:bg-stone-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          +
        </button>
      </div>

      <Button
        type="button"
        variant="primary"
        disabled={soldOut || maxReached}
        onClick={handleAddToCart}
        className="disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {soldOut ? t('soldOut') : t('addToCart')}
      </Button>
    </div>
  )
}
