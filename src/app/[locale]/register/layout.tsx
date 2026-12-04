import { NextIntlClientProvider } from 'next-intl'
import { getMessages, setRequestLocale } from 'next-intl/server'
import { buildClientMessages } from '@/lib/i18n/clientMessages'

export default async function RegisterLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  setRequestLocale(locale)
  const messages = (await getMessages()) as Record<string, unknown>

  return (
    <NextIntlClientProvider
      locale={locale}
      messages={buildClientMessages(messages, ['register', 'profile'])}
    >
      {children}
    </NextIntlClientProvider>
  )
}
