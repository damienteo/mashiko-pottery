'use client'

import { useEffect } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import IntentLink from '@/components/ui/IntentLink'
import Button from '@/components/ui/Button'
import { reportClientError } from '@/lib/errors/reportError'

interface ErrorPageProps {
  error: Error & { digest?: string }
  reset: () => void
}

export default function ErrorPage({ error, reset }: ErrorPageProps) {
  const t = useTranslations('common.errorPage')
  const locale = useLocale()

  useEffect(() => {
    reportClientError(error, { digest: error.digest })
  }, [error])

  return (
    <div className="max-w-xl mx-auto px-4 py-20 text-center">
      <h1 className="text-3xl sm:text-4xl font-semibold text-gray-900 dark:text-stone-100 font-[var(--font-serif)]">
        {t('title')}
      </h1>
      <p className="mt-4 text-base text-gray-600 dark:text-stone-400">
        {t('description')}
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-4">
        <Button variant="primary" onClick={reset}>
          {t('retry')}
        </Button>
        <IntentLink
          href={`/${locale}`}
          className="px-5 py-2.5 rounded font-medium bg-white dark:bg-stone-800 text-gray-800 dark:text-stone-100 border border-gray-300 dark:border-stone-700 hover:bg-gray-100 dark:hover:bg-stone-700 transition-colors"
        >
          {t('backHome')}
        </IntentLink>
      </div>
    </div>
  )
}
