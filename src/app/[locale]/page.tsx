import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import HomeClient from './HomeClient'
import { routing } from '@/i18n/routing'
import { catalogForStaticPage } from '@/lib/catalog/guard'
import { getCachedFeaturedPotters } from '@/lib/catalog/potters'
import { getCachedFeaturedProducts } from '@/lib/catalog/products'

export const revalidate = 604800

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
    namespace: 'meta.home',
  })
  return {
    title: t('title'),
    description: t('description'),
  }
}

export default async function Page({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  setRequestLocale(locale)

  const [potters, products] = await Promise.all([
    catalogForStaticPage(() => getCachedFeaturedPotters(3), []),
    catalogForStaticPage(() => getCachedFeaturedProducts(3), []),
  ])

  return <HomeClient initialPotters={potters} featuredProducts={products} />
}
