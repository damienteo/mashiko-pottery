'use client'

import { FormEvent, useEffect, useState } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import Link from 'next/link'
import Button from '@/components/ui/Button'
import { useToast } from '@/components/ui/Toast'
import { useAppSelector } from '@/store/hooks'
import { selectCurrentUser } from '@/store/user/authSlice'

export interface ReviewItem {
  id: number
  rating: number
  comment: string
  reviewerName: string
  createdAt: string
}

interface ProductReviewsProps {
  productId: number
  initialReviews?: ReviewItem[]
  initialAverageRating?: number
}

export default function ProductReviews({
  productId,
  initialReviews,
  initialAverageRating = 0,
}: ProductReviewsProps) {
  const t = useTranslations('product.reviews')
  const locale = useLocale()
  const user = useAppSelector(selectCurrentUser)
  const { success, error: toastError } = useToast()

  const [reviews, setReviews] = useState<ReviewItem[]>(initialReviews ?? [])
  const [averageRating, setAverageRating] = useState(initialAverageRating)
  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    if (initialReviews !== undefined) return
    let active = true
    fetch(`/api/reviews?productId=${productId}`, { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (data: { reviews?: ReviewItem[]; averageRating?: number } | null) => {
          if (active && data) {
            setReviews(Array.isArray(data.reviews) ? data.reviews : [])
            setAverageRating(data.averageRating ?? 0)
          }
        }
      )
      .catch(() => {})
    return () => {
      active = false
    }
  }, [productId, initialReviews])

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (isSubmitting || comment.trim().length < 3) return
    setIsSubmitting(true)
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId,
          rating,
          comment: comment.trim(),
        }),
      })
      if (!res.ok) throw new Error('Failed to submit review')
      const created = (await res.json()) as ReviewItem
      setReviews((prev) => [created, ...prev])
      setComment('')
      setRating(5)
      success(t('submitted'))
    } catch {
      toastError(t('error'))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="px-4 pb-12 sm:px-6 lg:px-8 max-w-6xl mx-auto">
      <section
        aria-labelledby="reviews-heading"
        className="border-t border-stone-200 dark:border-stone-800 pt-10 space-y-6"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2
            id="reviews-heading"
            className="text-xl font-serif font-semibold text-stone-900 dark:text-stone-100"
          >
            {t('title')}
          </h2>
          {reviews.length > 0 && (
            <p className="text-sm text-stone-600 dark:text-stone-400 tabular-nums">
              ★ {averageRating.toFixed(1)} ({reviews.length})
            </p>
          )}
        </div>

        {user ? (
          <form
            onSubmit={(e) => void handleSubmit(e)}
            className="rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#201d1a] p-5 space-y-4"
          >
            <div className="flex flex-wrap items-center gap-4">
              <label
                htmlFor="review-rating"
                className="text-sm font-medium text-stone-800 dark:text-stone-200"
              >
                {t('ratingLabel')}
              </label>
              <select
                id="review-rating"
                value={rating}
                onChange={(e) => setRating(Number(e.target.value))}
                className="rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#161412] text-stone-900 dark:text-stone-100 px-3 py-1.5 text-sm"
              >
                {[5, 4, 3, 2, 1].map((n) => (
                  <option key={n} value={n}>
                    {'★'.repeat(n)} ({n}/5)
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="review-comment"
                className="block text-sm font-medium text-stone-800 dark:text-stone-200 mb-1"
              >
                {t('commentLabel')}
              </label>
              <textarea
                id="review-comment"
                rows={3}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder={t('commentPlaceholder')}
                className="w-full rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#161412] text-stone-900 dark:text-stone-100 px-3 py-2 text-sm"
              />
            </div>
            <Button
              type="submit"
              variant="primary"
              disabled={isSubmitting || comment.trim().length < 3}
            >
              {isSubmitting ? t('submitting') : t('submit')}
            </Button>
          </form>
        ) : (
          <p className="text-sm text-stone-600 dark:text-stone-400">
            <Link
              href={`/${locale}/login?callback=${encodeURIComponent(
                `/${locale}/products/${productId}`
              )}`}
              className="text-[#9A4D2A] dark:text-[#d47b52] hover:underline font-medium"
            >
              {t('loginPrompt')}
            </Link>
          </p>
        )}

        {reviews.length === 0 ? (
          <p className="text-sm text-stone-500 dark:text-stone-400">
            {t('empty')}
          </p>
        ) : (
          <ul className="space-y-4">
            {reviews.map((review) => (
              <li
                key={review.id}
                className="rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#201d1a] p-4 space-y-1.5"
              >
                <div className="flex items-center justify-between text-xs text-stone-500 dark:text-stone-400">
                  <span className="font-medium text-stone-800 dark:text-stone-200">
                    {review.reviewerName}
                  </span>
                  <span className="text-[#9A4D2A] dark:text-[#d47b52]">
                    {'★'.repeat(review.rating)}
                  </span>
                </div>
                <p className="text-sm text-stone-700 dark:text-stone-300 leading-relaxed">
                  {review.comment}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
