import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { routing } from '@/i18n/routing'
import Breadcrumb from '@/components/ui/Breadcrumb'

interface ShippingSection {
  title: string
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
    namespace: 'pages.shipping.meta',
  })
  return {
    title: t('title'),
    description: t('description'),
  }
}

export default async function ShippingPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  setRequestLocale(locale)
  const t = await getTranslations('pages.shipping')
  const tProduct = await getTranslations('product')
  const sections = t.raw('sections') as ShippingSection[]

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
        <h1 className="text-3xl sm:text-4xl font-serif font-semibold text-stone-900 dark:text-stone-100 mb-4">
          {t('title')}
        </h1>
        <p className="text-lg text-stone-600 dark:text-stone-400 leading-relaxed mb-8">
          {t('subtitle')}
        </p>

        <div className="mb-10 rounded-md border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 px-4 py-3 text-sm text-amber-900 dark:text-amber-200">
          {t('demoNotice')}
        </div>

        <div className="space-y-6">
          {sections.map((section, idx) => (
            <div
              key={idx}
              className="rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#201d1a] p-6"
            >
              <h2 className="text-xl font-serif font-semibold text-stone-900 dark:text-stone-100 mb-2">
                {section.title}
              </h2>
              <p className="text-stone-700 dark:text-stone-300 leading-relaxed max-w-prose">
                {section.body}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
