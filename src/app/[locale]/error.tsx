'use client'

import { useLocale, useTranslations } from 'next-intl'
import IntentLink from '@/components/ui/IntentLink'
import Button from '@/components/ui/Button'

interface ErrorPageProps {
  error: Error & { digest?: string }
  reset: () => void
}

export default function ErrorPage({ reset }: ErrorPageProps) {
  const t = useTranslations('common.errorPage')
  const locale = useLocale()

  return (
    <div className="max-w-xl mx-auto px-4 py-20 text-center">
      <h1 className="text-3xl sm:text-4xl font-semibold text-gray-900 font-[var(--font-serif)]">
        {t('title')}
      </h1>
      <p className="mt-4 text-base text-gray-600">{t('description')}</p>
      <div className="mt-8 flex flex-wrap justify-center gap-4">
        <Button variant="primary" onClick={reset}>
          {t('retry')}
        </Button>
        <IntentLink
          href={`/${locale}`}
          className="px-5 py-2.5 rounded font-medium bg-white text-gray-800 border border-gray-300 hover:bg-gray-100 transition-colors"
        >
          {t('backHome')}
        </IntentLink>
      </div>
    </div>
  )
}
