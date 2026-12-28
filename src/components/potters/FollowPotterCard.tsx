'use client'

import { FormEvent, useEffect, useRef, useState } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { useAppSelector } from '@/store/hooks'
import { selectCurrentUser } from '@/store/user/authSlice'
import { useToast } from '@/components/ui/Toast'
import Button from '@/components/ui/Button'
import { logFollowPotter } from '@/lib/analytics'

interface FollowPotterCardProps {
  potterId: number
  potterName: string
  compact?: boolean
}

export default function FollowPotterCard({
  potterId,
  potterName,
  compact = false,
}: FollowPotterCardProps) {
  const t = useTranslations('potter.follow')
  const locale = useLocale()
  const currentUser = useAppSelector(selectCurrentUser)
  const { success, error: toastError } = useToast()

  const [email, setEmail] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [subscribed, setSubscribed] = useState(false)
  const hasPrefilledRef = useRef(false)

  useEffect(() => {
    if (currentUser?.email && !hasPrefilledRef.current) {
      hasPrefilledRef.current = true
      setEmail(currentUser.email)
    }
  }, [currentUser?.email])

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    const trimmed = email.trim()
    if (!trimmed || submitting) return
    setSubmitting(true)
    try {
      const res = await fetch(`/api/potters/${potterId}/follow`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: trimmed, locale }),
      })
      if (!res.ok) {
        toastError(t('error'))
        return
      }
      setSubscribed(true)
      logFollowPotter({ id: potterId, name: potterName })
      success(t('success', { name: potterName }))
    } catch {
      toastError(t('error'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      className={`rounded-lg border border-stone-200 dark:border-stone-800 bg-stone-50/80 dark:bg-[#201d1a] ${compact ? 'p-4 mt-4 mb-5' : 'p-5 mt-6'}`}
    >
      <div className="flex items-start gap-2.5 mb-2.5">
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.6}
          className="w-4 h-4 mt-0.5 shrink-0 text-[#9A4D2A] dark:text-[#e39169]"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0"
          />
        </svg>
        <div>
          <p className="text-sm font-medium text-stone-900 dark:text-stone-100">
            {t('title', { name: potterName })}
          </p>
          <p className="text-xs text-stone-600 dark:text-stone-400 mt-0.5">
            {t('subtitle')}
          </p>
        </div>
      </div>

      {subscribed ? (
        <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
          {t('success', { name: potterName })}
        </p>
      ) : (
        <form
          onSubmit={(e) => {
            void handleSubmit(e)
          }}
          className="flex flex-col sm:flex-row gap-2"
        >
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={t('emailPlaceholder')}
            aria-label={t('emailPlaceholder')}
            className="w-full sm:flex-1 min-w-0 h-10 px-3 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#161412] text-sm text-stone-900 dark:text-stone-100 placeholder:text-stone-400 dark:placeholder:text-stone-500 focus:outline-none focus:ring-2 focus:ring-stone-900 dark:focus:ring-stone-300"
          />
          <Button
            type="submit"
            variant="secondary"
            disabled={submitting || !email.trim()}
            className="h-10 px-4 text-xs sm:text-sm whitespace-nowrap shrink-0"
          >
            {submitting ? t('submitting') : t('cta')}
          </Button>
        </form>
      )}
    </div>
  )
}
