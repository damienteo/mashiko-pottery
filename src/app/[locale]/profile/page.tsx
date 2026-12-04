import type { Metadata } from 'next'
import { NextIntlClientProvider } from 'next-intl'
import { getMessages, getTranslations } from 'next-intl/server'

import ProfileClient from './ProfileClient'
import { routing } from '@/i18n/routing'
import { buildClientMessages } from '@/lib/i18n/clientMessages'

export const dynamic = 'force-dynamic'

export function generateStaticParams() {
  // Build locale‐prefixed paths
  return routing.locales.map((locale) => ({ locale }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params

  const t = await getTranslations({
    locale: locale,
    namespace: 'profile',
  })
  return {
    title: t('title'),
    description: t('description') ?? t('title'),
  }
}

export default async function ProfilePage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  const messages = (await getMessages()) as Record<string, unknown>
  return (
    <NextIntlClientProvider
      locale={locale}
      messages={buildClientMessages(messages, ['profile'])}
    >
      <ProfileClient />
    </NextIntlClientProvider>
  )
}
