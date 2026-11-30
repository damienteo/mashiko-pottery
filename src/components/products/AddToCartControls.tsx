'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { useAppDispatch } from '@/store/hooks'
import { addToCart } from '@/store/cartSlice'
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
  const { success } = useToast()

  const soldOut = stock === 0
  const maxQuantity = typeof stock === 'number' && stock > 0 ? stock : 10
  const [quantity, setQuantity] = useState(1)

  const handleDecrement = () => {
    setQuantity((q) => Math.max(1, q - 1))
  }

  const handleIncrement = () => {
    setQuantity((q) => Math.min(maxQuantity, q + 1))
  }

  const handleAddToCart = () => {
    if (soldOut) return
    dispatch(
      addToCart({
        id: productId,
        title,
        price,
        quantity,
        image,
      })
    )
    logAddToCart({ id: productId, title, price }, quantity)
    success(t('addedToCart', { title, quantity }))
  }

  return (
    <div className="mb-4 flex flex-wrap items-center gap-3">
      <div
        className="inline-flex items-center rounded border border-gray-300 bg-white"
        aria-label={t('quantity')}
      >
        <button
          type="button"
          onClick={handleDecrement}
          disabled={soldOut || quantity <= 1}
          aria-label={t('decreaseQuantity')}
          className="px-3 py-2 text-gray-700 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          −
        </button>
        <span className="px-3 py-2 text-sm font-medium min-w-[2.25rem] text-center">
          {soldOut ? 0 : quantity}
        </span>
        <button
          type="button"
          onClick={handleIncrement}
          disabled={soldOut || quantity >= maxQuantity}
          aria-label={t('increaseQuantity')}
          className="px-3 py-2 text-gray-700 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          +
        </button>
      </div>

      <Button
        type="button"
        variant="primary"
        disabled={soldOut}
        onClick={handleAddToCart}
        className="disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {soldOut ? t('soldOut') : t('addToCart')}
      </Button>
    </div>
  )
}
