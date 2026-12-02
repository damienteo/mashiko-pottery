import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { routing } from '@/i18n/routing'
import Breadcrumb from '@/components/ui/Breadcrumb'

interface LegalSection {
  heading: string
  body: string
}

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
    namespace: 'pages.privacy.meta',
  })
  return {
    title: t('title'),
    description: t('description'),
  }
}

export default async function PrivacyPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  setRequestLocale(locale)
  const t = await getTranslations('pages.privacy')
  const tProduct = await getTranslations('product')
  const sections = t.raw('sections') as LegalSection[]

  return (
    <div className="bg-[#faf7f2] dark:bg-[#161412]">
      <section className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <Breadcrumb
          items={[
            { label: tProduct('home'), href: `/${locale}` },
            { label: t('title') },
          ]}
          className="mb-6"
        />
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9A4D2A] dark:text-[#d47b52] mb-3">
          {t('eyebrow')}
        </p>
        <h1 className="text-3xl sm:text-4xl font-serif font-semibold text-stone-900 dark:text-stone-100 mb-2">
          {t('title')}
        </h1>
        <p className="text-sm text-stone-500 dark:text-stone-400 mb-6">
          {t('lastUpdated')}
        </p>
        <p className="text-stone-700 dark:text-stone-300 leading-relaxed mb-10 max-w-prose">
          {t('intro')}
        </p>

        <div className="space-y-8 border-t border-stone-200 dark:border-stone-800 pt-8">
          {sections.map((section, idx) => (
            <div key={idx}>
              <h2 className="text-xl font-serif font-semibold text-stone-900 dark:text-stone-100 mb-2">
                {section.heading}
              </h2>
              <p className="text-stone-600 dark:text-stone-400 leading-relaxed max-w-prose">
                {section.body}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
