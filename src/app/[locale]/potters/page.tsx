import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { routing } from '@/i18n/routing'
import { buildLocaleAlternates } from '@/lib/seo/alternates'
import { catalogForStaticPage } from '@/lib/catalog/guard'
import { emptyPotterList, getCachedPotterList } from '@/lib/catalog/potters'
import { slimPotterForLocale } from '@/lib/catalog/slimPayload'
import PotterGrid from '@/components/potters/PotterGrid'
import PottersCatalog from './PottersCatalog'
import IntentLink from '@/components/ui/IntentLink'
import Breadcrumb from '@/components/ui/Breadcrumb'
import type { Locale } from '@/types/i18n'

export const revalidate = false

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({
    locale,
    namespace: 'meta.potters',
  })
  const title = t('title')
  const description = t('description')
  return {
    title,
    description,
    alternates: buildLocaleAlternates(locale, '/potters'),
    openGraph: {
      title,
      description,
    },
  }
}

export default async function PottersPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  setRequestLocale(locale)
  const typedLocale = locale as Locale
  const t = await getTranslations()

  const query = {
    page: 1,
    limit: 9,
    includeProducts: false as const,
  }
  const rawInitialData = await catalogForStaticPage(
    () => getCachedPotterList(JSON.stringify(query)),
    emptyPotterList(query)
  )
  const initialData = {
    ...rawInitialData,
    potters: rawInitialData.potters.map((p) =>
      slimPotterForLocale(p, typedLocale)
    ),
  }

  return (
    <section className="py-10 sm:py-12 bg-[#faf7f2] dark:bg-[#161412]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Breadcrumb
          items={[
            { label: t('product.home'), href: `/${typedLocale}` },
            { label: t('potters.title') },
          ]}
          className="mb-5"
        />

        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-6 pb-6 border-b border-stone-200 dark:border-stone-800">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9A4D2A] dark:text-[#d47b52] mb-2">
              {t('potters.eyebrow')}
            </p>
            <h1 className="text-3xl sm:text-4xl font-serif font-semibold text-stone-900 dark:text-stone-100 leading-tight">
              {t('potters.title')}
            </h1>
            <p className="mt-2 text-sm sm:text-base text-stone-600 dark:text-stone-400">
              {t('potters.subtitle')}
            </p>
          </div>
          {typeof initialData.pagination?.total === 'number' && (
            <span className="inline-flex items-center self-start sm:self-auto rounded-full bg-white dark:bg-[#1b1815] border border-stone-200 dark:border-stone-800 px-3.5 py-1.5 text-xs sm:text-sm font-medium text-stone-700 dark:text-stone-300 tabular-nums shrink-0">
              {t('potters.totalStudios', {
                count: initialData.pagination.total,
              })}
            </span>
          )}
        </div>

        <div
          role="note"
          className="mb-8 rounded-lg border border-amber-300/70 dark:border-amber-800/60 bg-amber-50/80 dark:bg-amber-950/30 px-4 py-3 text-sm text-amber-950 dark:text-amber-200 leading-relaxed"
        >
          {t('potters.sampleDataNotice')}
        </div>

        {initialData.potters.length === 0 ? (
          <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1b1815] p-12 text-center">
            <p className="text-stone-600 dark:text-stone-400">
              {t('potters.empty')}
            </p>
            <IntentLink
              href={`/${typedLocale}/products`}
              className="mt-4 inline-block text-sm font-medium text-[#9A4D2A] dark:text-[#d47b52] hover:underline"
            >
              {t('potters.browseProducts')}
            </IntentLink>
          </div>
        ) : (
          <PottersCatalog
            initialData={initialData}
            locale={typedLocale}
            serverGrid={
              <PotterGrid potters={initialData.potters} locale={typedLocale} />
            }
          />
        )}
      </div>
    </section>
  )
}
