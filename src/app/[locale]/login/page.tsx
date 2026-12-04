import type { Metadata } from 'next'
import { NextIntlClientProvider } from 'next-intl'
import { getMessages, getTranslations } from 'next-intl/server'

import LoginClient from './LoginClient'
import { routing } from '@/i18n/routing'
import { buildClientMessages } from '@/lib/i18n/clientMessages'
import { parseCallbackParam } from '@/lib/i18n/callback'
import { documentTitle } from '@/lib/catalog/trimAtBoundary'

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

  const [t, tCommon] = await Promise.all([
    getTranslations({
      locale: locale,
      namespace: 'common.login',
    }),
    getTranslations({
      locale: locale,
      namespace: 'common.site',
    }),
  ])
  return {
    title: documentTitle(t('title'), tCommon('title')),
    description: t('description') ?? t('title'),
  }
}

export default async function LoginPage(context: {
  params: Promise<{ locale: string }>
  searchParams: Promise<{ callback?: string; error?: string }>
}) {
  const { locale } = await context.params
  const [{ callback: raw, error }, messages] = await Promise.all([
    context.searchParams,
    getMessages() as Promise<Record<string, unknown>>,
  ])
  const callback = parseCallbackParam(raw, `/${locale}`)

  return (
    <NextIntlClientProvider
      locale={locale}
      messages={buildClientMessages(messages, ['register'])}
    >
      <LoginClient callback={callback} authCallbackError={error === 'auth'} />
    </NextIntlClientProvider>
  )
}
