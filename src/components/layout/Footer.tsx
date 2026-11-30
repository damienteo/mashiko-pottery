import IntentLink from '@/components/ui/IntentLink'
import { getLocale, getTranslations } from 'next-intl/server'

export default async function Footer() {
  const t = await getTranslations()
  const locale = await getLocale()

  return (
    <footer className="bg-white border-t border-gray-200 py-8 px-4">
      <nav
        aria-label="Footer navigation"
        className="flex flex-wrap justify-center gap-x-4 sm:gap-x-6 gap-y-2 mb-3 text-sm text-gray-700"
      >
        <IntentLink href={`/${locale}/products`} className="hover:underline">
          {t('footer.nav.shop')}
        </IntentLink>
        <IntentLink href={`/${locale}/about`} className="hover:underline">
          {t('footer.nav.about')}
        </IntentLink>
        <IntentLink href={`/${locale}/faq`} className="hover:underline">
          {t('footer.nav.faq')}
        </IntentLink>
        <IntentLink href={`/${locale}/shipping`} className="hover:underline">
          {t('footer.nav.shipping')}
        </IntentLink>
        <IntentLink href={`/${locale}/contact`} className="hover:underline">
          {t('footer.nav.contact')}
        </IntentLink>
      </nav>
      <nav
        aria-label="Legal"
        className="flex flex-wrap justify-center gap-x-6 gap-y-2 mb-4 text-xs text-gray-500"
      >
        <IntentLink href={`/${locale}/privacy`} className="hover:underline">
          {t('footer.legal.privacy')}
        </IntentLink>
        <IntentLink href={`/${locale}/terms`} className="hover:underline">
          {t('footer.legal.terms')}
        </IntentLink>
      </nav>
      <div className="text-center text-sm text-gray-500">
        &copy; {new Date().getFullYear()} Mashiko Pottery
      </div>
    </footer>
  )
}
