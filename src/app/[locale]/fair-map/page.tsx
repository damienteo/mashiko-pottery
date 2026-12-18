import type { Metadata } from 'next'
import { NextIntlClientProvider } from 'next-intl'
import {
  getMessages,
  getTranslations,
  setRequestLocale,
} from 'next-intl/server'
import { routing } from '@/i18n/routing'
import { buildLocaleAlternates } from '@/lib/seo/alternates'
import { catalogForStaticPage } from '@/lib/catalog/guard'
import { getCachedFairStalls } from '@/lib/catalog/fairStalls'
import { compactFairStalls } from '@/lib/catalog/slimPayload'
import PrototypeDisclaimerBanner from '@/components/fair-map/PrototypeDisclaimerBanner'
import FairMapExplorer from '@/components/fair-map/FairMapExplorer'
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
  const typedLocale = (
    routing.locales.includes(locale as Locale) ? locale : routing.defaultLocale
  ) as Locale
  const t = await getTranslations({
    locale: typedLocale,
    namespace: 'meta.fairMap',
  })
  const title = t('title')
  const description = t('description')

  return {
    title,
    description,
    alternates: buildLocaleAlternates(typedLocale, '/fair-map'),
    openGraph: {
      title,
      description,
    },
  }
}

export default async function FairMapPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  const typedLocale = (
    routing.locales.includes(locale as Locale) ? locale : routing.defaultLocale
  ) as Locale
  setRequestLocale(typedLocale)

  const [messages, stalls] = await Promise.all([
    getMessages() as Promise<Record<string, unknown>>,
    catalogForStaticPage(() => getCachedFairStalls(), []),
  ])

  const productsMsg = (messages.products ?? {}) as Record<string, unknown>
  const fairMapMessages: Record<string, unknown> = {
    fairMap: messages.fairMap,
    product: messages.product,
    products: { categories: productsMsg.categories },
    common: messages.common,
    status: messages.status,
  }

  const { cloudinaryBase, stalls: compactStalls } = compactFairStalls(
    stalls,
    typedLocale
  )

  return (
    <NextIntlClientProvider locale={typedLocale} messages={fairMapMessages}>
      <link rel="preconnect" href="https://tile.openstreetmap.org" />
      <link rel="dns-prefetch" href="https://tile.openstreetmap.org" />
      <PrototypeDisclaimerBanner />
      <FairMapExplorer
        stalls={compactStalls}
        cloudinaryBase={cloudinaryBase}
        locale={typedLocale}
      />
    </NextIntlClientProvider>
  )
}
