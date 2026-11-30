import { getLocale, getTranslations } from 'next-intl/server'
import IntentLink from '@/components/ui/IntentLink'

export default async function NotFound() {
  const t = await getTranslations('common.notFound')
  const locale = await getLocale()

  return (
    <div className="max-w-xl mx-auto px-4 py-20 text-center">
      <p className="text-sm font-medium uppercase tracking-widest text-gray-500">
        {t('code')}
      </p>
      <h1 className="mt-2 text-3xl sm:text-4xl font-semibold text-gray-900 font-[var(--font-serif)]">
        {t('title')}
      </h1>
      <p className="mt-4 text-base text-gray-600">{t('description')}</p>
      <div className="mt-8 flex flex-wrap justify-center gap-4">
        <IntentLink
          href={`/${locale}`}
          className="px-5 py-2.5 rounded font-medium bg-gray-900 text-white hover:bg-gray-800 transition-colors"
        >
          {t('backHome')}
        </IntentLink>
        <IntentLink
          href={`/${locale}/products`}
          className="px-5 py-2.5 rounded font-medium bg-white text-gray-800 border border-gray-300 hover:bg-gray-100 transition-colors"
        >
          {t('browseProducts')}
        </IntentLink>
      </div>
    </div>
  )
}
