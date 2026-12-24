import type { Metadata } from 'next'
import { Suspense } from 'react'
import {
  getMessages,
  getTranslations,
  setRequestLocale,
} from 'next-intl/server'
import { NextIntlClientProvider, hasLocale } from 'next-intl'
import { routing } from '@/i18n/routing'
import { buildClientMessages } from '@/lib/i18n/clientMessages'
import { buildLocaleAlternates, getBaseUrl } from '@/lib/seo/alternates'
import { notFound } from 'next/navigation'
import { SpeedInsights } from '@vercel/speed-insights/next'
import dynamic from 'next/dynamic'
import { Inter, Playfair_Display } from 'next/font/google'

import Analytics from './ClientAnalytics'
import StoreProvider from './StoreProvider'
import { CurrencyProvider } from '@/components/currency/CurrencyProvider'
import { ThemeProvider } from '@/components/layout/ThemeProvider'
import Navbar from '@/components/layout/Navbar'
import DemoBanner from '@/components/layout/DemoBanner'
import Footer from '@/components/layout/Footer'
import {
  NavigationPendingMain,
  NavigationPendingProvider,
} from '@/components/navigation/NavigationPendingProvider'
import './globals.css'

const AuthLoader = dynamic(() => import('@/components/auth/AuthLoader'))
const ToasterContainer = dynamic(() =>
  import('@/components/ui/Toast').then((mod) => mod.ToasterContainer)
)

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
})
const playfair = Playfair_Display({
  subsets: ['latin'],
  variable: '--font-playfair',
  display: 'swap',
})

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  if (!hasLocale(routing.locales, locale)) {
    notFound()
  }
  const t = await getTranslations({
    locale,
    namespace: 'meta',
  })
  const baseUrl = getBaseUrl()

  return {
    metadataBase: new URL(baseUrl),
    title: {
      default: t('home.title'),
      template: t('titleTemplate'),
    },
    description: t('home.description'),
    alternates: buildLocaleAlternates(locale),
    openGraph: {
      title: t('home.title'),
      description: t('home.description'),
    },
  }
}

interface RootLayoutProps {
  children: React.ReactNode
  params: Promise<{ locale: string }>
}

export default async function RootLayout({
  children,
  params,
}: RootLayoutProps) {
  const { locale } = await params
  if (!hasLocale(routing.locales, locale)) {
    notFound()
  }
  setRequestLocale(locale)
  const messages = (await getMessages()) as Record<string, unknown>

  // Ship only namespaces needed by public client components on every page;
  // route-only namespaces (checkout, register, profile) are provided by their
  // own route layouts/pages, and server-only namespaces stay off client HTML.
  const clientMessages = buildClientMessages(messages)

  // Latin only: CJK glyphs use the locale system stacks in globals.css.
  // Instantiating Noto here would emit every unicode-range @font-face on
  // every locale, including the unused family's CSS.
  return (
    <html
      lang={locale}
      suppressHydrationWarning
      className={`${inter.variable} ${playfair.variable} antialiased`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('theme');var d=t==='dark'||(t!=='light'&&window.matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.classList.toggle('dark',d);}catch(e){}})();`,
          }}
        />
        <link
          rel="preconnect"
          href={
            process.env.NEXT_PUBLIC_R2_PUBLIC_URL ||
            'https://pottery-media.damienteo.com'
          }
          crossOrigin="anonymous"
        />
        <link
          rel="dns-prefetch"
          href={
            process.env.NEXT_PUBLIC_R2_PUBLIC_URL ||
            'https://pottery-media.damienteo.com'
          }
        />
      </head>
      <body className="flex flex-col min-h-screen bg-[#faf7f2] text-stone-900 dark:bg-[#161412] dark:text-stone-100">
        <NextIntlClientProvider locale={locale} messages={clientMessages}>
          <ThemeProvider locale={locale}>
            <StoreProvider>
              <CurrencyProvider>
                <AuthLoader />
                {process.env.NEXT_PUBLIC_GA_ID ? (
                  <Suspense fallback={null}>
                    <Analytics />
                  </Suspense>
                ) : null}
                <NavigationPendingProvider>
                  <Navbar />
                  <DemoBanner />
                  <ToasterContainer />
                  <NavigationPendingMain>{children}</NavigationPendingMain>
                  <Footer />
                </NavigationPendingProvider>
              </CurrencyProvider>
            </StoreProvider>
          </ThemeProvider>
        </NextIntlClientProvider>
        {process.env.NODE_ENV === 'production' ? <SpeedInsights /> : null}
      </body>
    </html>
  )
}
