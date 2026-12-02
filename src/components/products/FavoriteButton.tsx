'use client'

import { useEffect, useState } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { useRouter } from 'next/navigation'
import { useToast } from '@/components/ui/Toast'
import { useAppSelector } from '@/store/hooks'
import { selectCurrentUser } from '@/store/user/authSlice'

export default function FavoriteButton({ productId }: { productId: number }) {
  const t = useTranslations('product.favorites')
  const locale = useLocale()
  const router = useRouter()
  const { error: toastError } = useToast()
  const user = useAppSelector(selectCurrentUser)

  const [favorited, setFavorited] = useState(false)
  const [isToggling, setIsToggling] = useState(false)

  useEffect(() => {
    if (!user) {
      setFavorited(false)
      return
    }
    let active = true
    fetch(`/api/favorites?productId=${productId}`, { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { favorited?: boolean } | null) => {
        if (active && data && typeof data.favorited === 'boolean') {
          setFavorited(data.favorited)
        }
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [productId, user])

  const handleToggle = async () => {
    if (isToggling) return
    setIsToggling(true)
    try {
      const res = await fetch('/api/favorites', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId }),
      })
      if (res.status === 401) {
        toastError(t('loginRequired'))
        router.push(
          `/${locale}/login?callback=${encodeURIComponent(
            `/${locale}/products/${productId}`
          )}`
        )
        return
      }
      if (!res.ok) throw new Error('Failed to toggle favorite')
      const data = (await res.json()) as { favorited: boolean }
      setFavorited(Boolean(data.favorited))
    } catch {
      toastError(t('loginRequired'))
    } finally {
      setIsToggling(false)
    }
  }

  return (
    <button
      type="button"
      onClick={() => void handleToggle()}
      disabled={isToggling}
      aria-pressed={favorited}
      className={`inline-flex w-full h-11 items-center justify-center gap-2 rounded-md border px-4 text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
        favorited
          ? 'border-[#9A4D2A] bg-[#9A4D2A]/10 text-[#9A4D2A] dark:border-[#d47b52] dark:text-[#d47b52]'
          : 'border-stone-300 dark:border-stone-700 text-stone-700 dark:text-stone-300 hover:border-stone-900 dark:hover:border-stone-400'
      }`}
    >
      <svg
        className="h-4 w-4"
        viewBox="0 0 24 24"
        fill={favorited ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
      </svg>
      <span>{favorited ? t('saved') : t('save')}</span>
    </button>
  )
}
