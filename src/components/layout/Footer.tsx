import { Suspense } from 'react'
import IntentLink from '@/components/ui/IntentLink'
import { getLocale, getTranslations } from 'next-intl/server'
import LanguageSelector from './LanguageSelector'

export default async function Footer() {
  const t = await getTranslations()
  const locale = await getLocale()

  return (
    <footer className="bg-stone-100 dark:bg-[#1c1916] border-t border-stone-200 dark:border-stone-800 py-12 px-4 sm:px-6 lg:px-8 text-stone-700 dark:text-stone-300">
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pb-8 border-b border-stone-200 dark:border-stone-800">
          <div>
            <IntentLink
              href={`/${locale}`}
              className="text-xl font-serif font-semibold text-stone-900 dark:text-stone-100 tracking-tight"
            >
              {t('common.site.title')}
            </IntentLink>
            <p className="mt-3 text-sm text-stone-600 dark:text-stone-400 leading-relaxed max-w-xs">
              {t('footer.brandSummary')}
            </p>
            <p className="mt-3 text-xs uppercase tracking-widest text-stone-500 dark:text-stone-400">
              {t('footer.origin')}
            </p>
          </div>

          <nav aria-label={t('footer.sections.explore')}>
            <h2 className="text-xs font-semibold uppercase tracking-widest text-stone-500 dark:text-stone-400 mb-3">
              {t('footer.sections.explore')}
            </h2>
            <ul className="space-y-1 text-sm">
              <li>
                <IntentLink
                  href={`/${locale}/products`}
                  className="inline-block py-1 hover:text-stone-900 dark:hover:text-stone-100 hover:underline underline-offset-4"
                >
                  {t('footer.nav.shop')}
                </IntentLink>
              </li>
              <li>
                <IntentLink
                  href={`/${locale}/potters`}
                  className="inline-block py-1 hover:text-stone-900 dark:hover:text-stone-100 hover:underline underline-offset-4"
                >
                  {t('footer.nav.potters')}
                </IntentLink>
              </li>
              <li>
                <IntentLink
                  href={`/${locale}/fair-map`}
                  className="inline-block py-1 hover:text-stone-900 dark:hover:text-stone-100 hover:underline underline-offset-4"
                >
                  {t('footer.nav.fairMap')}
                </IntentLink>
              </li>
              <li>
                <IntentLink
                  href={`/${locale}/glazes`}
                  className="inline-block py-1 hover:text-stone-900 dark:hover:text-stone-100 hover:underline underline-offset-4"
                >
                  {t('footer.nav.glazes')}
                </IntentLink>
              </li>
              <li>
                <IntentLink
                  href={`/${locale}/about`}
                  className="inline-block py-1 hover:text-stone-900 dark:hover:text-stone-100 hover:underline underline-offset-4"
                >
                  {t('footer.nav.about')}
                </IntentLink>
              </li>
              <li>
                <IntentLink
                  href={`/${locale}/faq`}
                  className="inline-block py-1 hover:text-stone-900 dark:hover:text-stone-100 hover:underline underline-offset-4"
                >
                  {t('footer.nav.faq')}
                </IntentLink>
              </li>
            </ul>
          </nav>

          <nav aria-label={t('footer.sections.policies')}>
            <h2 className="text-xs font-semibold uppercase tracking-widest text-stone-500 dark:text-stone-400 mb-3">
              {t('footer.sections.policies')}
            </h2>
            <ul className="space-y-1 text-sm">
              <li>
                <IntentLink
                  href={`/${locale}/shipping`}
                  className="inline-block py-1 hover:text-stone-900 dark:hover:text-stone-100 hover:underline underline-offset-4"
                >
                  {t('footer.nav.shipping')}
                </IntentLink>
              </li>
              <li>
                <IntentLink
                  href={`/${locale}/contact`}
                  className="inline-block py-1 hover:text-stone-900 dark:hover:text-stone-100 hover:underline underline-offset-4"
                >
                  {t('footer.nav.contact')}
                </IntentLink>
              </li>
              <li>
                <IntentLink
                  href={`/${locale}/privacy`}
                  className="inline-block py-1 hover:text-stone-900 dark:hover:text-stone-100 hover:underline underline-offset-4"
                >
                  {t('footer.legal.privacy')}
                </IntentLink>
              </li>
              <li>
                <IntentLink
                  href={`/${locale}/terms`}
                  className="inline-block py-1 hover:text-stone-900 dark:hover:text-stone-100 hover:underline underline-offset-4"
                >
                  {t('footer.legal.terms')}
                </IntentLink>
              </li>
            </ul>
          </nav>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-stone-500 dark:text-stone-400">
          <span>
            {t('footer.copyright', { year: new Date().getFullYear() })}
          </span>
          <Suspense fallback={null}>
            <LanguageSelector className="min-h-9" />
          </Suspense>
        </div>
      </div>
    </footer>
  )
}
