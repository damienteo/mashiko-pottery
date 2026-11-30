import IntentLink from '@/components/ui/IntentLink'
import { getLocale, getTranslations } from 'next-intl/server'
import {
  PRODUCT_CATEGORIES,
  productCategoryLabel,
} from '@/constants/productCategories'

export default async function CategoryStrip() {
  const tHome = await getTranslations('home.categories')
  const tCategories = await getTranslations('products.categories')
  const locale = await getLocale()

  return (
    <section className="py-10 px-4 sm:px-6 lg:px-8 bg-[#faf7f2] dark:bg-[#161412] border-t border-stone-200 dark:border-stone-800">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2 mb-6">
          <div>
            <h2 className="text-xl md:text-2xl font-serif font-semibold text-stone-900 dark:text-stone-100">
              {tHome('title')}
            </h2>
            <p className="mt-1 text-sm italic text-stone-600 dark:text-stone-400">
              {tHome('subtitle')}
            </p>
          </div>
          <IntentLink
            href={`/${locale}/products`}
            className="text-sm font-medium text-[#9A4D2A] dark:text-[#d47b52] hover:underline self-start sm:self-auto"
          >
            {tHome('viewAll')} →
          </IntentLink>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-2.5 sm:gap-3">
          {PRODUCT_CATEGORIES.map((category) => (
            <IntentLink
              key={category}
              href={`/${locale}/products?category=${category}`}
              className="group flex items-center justify-center rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1b1815] px-3 py-3 text-center text-xs sm:text-sm font-medium text-stone-800 dark:text-stone-200 hover:border-[#9A4D2A] dark:hover:border-[#d47b52] hover:text-[#9A4D2A] dark:hover:text-[#d47b52] transition-colors"
            >
              {productCategoryLabel(tCategories, category)}
            </IntentLink>
          ))}
        </div>
      </div>
    </section>
  )
}
