'use client'

import { useState, FormEvent } from 'react'
import { useTranslations } from 'next-intl'
import { useToast } from '@/components/ui/Toast'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function NewsletterForm() {
  const t = useTranslations('newsletter')
  const { success, error: toastError } = useToast()
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const trimmed = email.trim()

    if (!EMAIL_RE.test(trimmed)) {
      const msg = t('invalidEmail')
      setError(msg)
      toastError(msg)
      return
    }

    setError(null)
    success(t('demoSuccess', { email: trimmed }))
    setEmail('')
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="w-full">
      <div className="flex flex-col sm:flex-row gap-2">
        <label htmlFor="newsletter-email" className="sr-only">
          {t('emailLabel')}
        </label>
        <input
          id="newsletter-email"
          type="email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value)
            if (error) setError(null)
          }}
          placeholder={t('placeholder')}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={error ? 'newsletter-email-error' : undefined}
          className="w-full px-4 py-2.5 border border-stone-300 dark:border-stone-700 rounded-md bg-white dark:bg-[#1f1c19] text-stone-900 dark:text-stone-100 placeholder:text-stone-400 dark:placeholder:text-stone-500 focus:outline-none focus:ring-2 focus:ring-stone-900 dark:focus:ring-stone-300 focus:border-stone-900 dark:focus:border-stone-300 transition-colors"
        />
        <button
          type="submit"
          className="shrink-0 px-6 py-2.5 bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 font-medium rounded-md hover:bg-stone-800 dark:hover:bg-stone-200 focus:outline-none focus:ring-2 focus:ring-stone-900 dark:focus:ring-stone-300 focus:ring-offset-2 dark:focus:ring-offset-[#161412] transition-colors cursor-pointer"
        >
          {t('button')}
        </button>
      </div>
      {error && (
        <p
          id="newsletter-email-error"
          role="alert"
          className="mt-2 text-sm text-red-700 dark:text-red-400 text-left"
        >
          {error}
        </p>
      )}
    </form>
  )
}
