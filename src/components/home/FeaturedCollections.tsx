import IntentLink from '@/components/ui/IntentLink'
import ProductGrid from '@/components/products/ProductGrid'
import { getLocale, getTranslations } from 'next-intl/server'
import type { Product } from '@/types/product'
import type { Locale } from '@/types/i18n'

export default async function FeaturedCollections({
  products,
}: {
  products: Product[]
}) {
  const t = await getTranslations()
  const locale = (await getLocale()) as Locale

  return (
    <section className="py-14 px-4 sm:px-6 lg:px-8 bg-[#faf7f2] dark:bg-[#161412]">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2 mb-8">
          <div>
            <h2 className="text-2xl md:text-3xl font-serif font-semibold text-stone-900 dark:text-stone-100">
              {t('featured.title')}
            </h2>
            <p className="mt-1 italic text-stone-600 dark:text-stone-400">
              {t('featured.season')}
            </p>
          </div>
          <IntentLink
            href={`/${locale}/products`}
            className="inline-flex items-center justify-center self-start sm:self-auto px-5 py-2.5 rounded-md border border-stone-900 dark:border-stone-300 text-stone-900 dark:text-stone-100 text-sm font-medium hover:bg-stone-900 hover:text-white dark:hover:bg-stone-100 dark:hover:text-stone-900 transition-colors"
          >
            {t('featured.viewAll')}
          </IntentLink>
        </div>

        {products.length === 0 ? (
          <p className="text-center text-stone-500 dark:text-stone-400 min-h-64 flex items-center justify-center">
            {t('featured.empty')}
          </p>
        ) : (
          <ProductGrid
            products={products}
            locale={locale}
            variant="compact"
            className="flex flex-nowrap overflow-x-auto snap-x scroll-pl-4 gap-4 -mx-4 px-4 pb-2 sm:mx-0 sm:px-0 sm:pb-0 sm:grid sm:grid-cols-3 sm:gap-8 no-scrollbar [&>article]:w-[76vw] [&>article]:shrink-0 [&>article]:snap-start sm:[&>article]:w-auto"
          />
        )}
      </div>
    </section>
  )
}
