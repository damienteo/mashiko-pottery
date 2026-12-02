import type { ReactNode } from 'react'
import IntentLink from '@/components/ui/IntentLink'
import { getLocale, getTranslations } from 'next-intl/server'
import {
  PRODUCT_CATEGORIES,
  productCategoryLabel,
  type ProductCategory,
} from '@/constants/productCategories'

const CATEGORY_ICONS: Record<ProductCategory, ReactNode> = {
  vase: (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      className="w-7 h-7"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M9 4h6m-5 0c0 2.5-2.5 4.5-2.5 8.5 0 3.5 1.8 6.5 4.5 7.5 2.7-1 4.5-4 4.5-7.5C16.5 8.5 14 6.5 14 4"
      />
    </svg>
  ),
  cup: (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      className="w-7 h-7"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M6 6h9v9a4 4 0 01-4 4h-1a4 4 0 01-4-4V6zm9 2h2a2.5 2.5 0 010 5h-2"
      />
    </svg>
  ),
  plate: (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      className="w-7 h-7"
    >
      <ellipse cx="12" cy="12" rx="9" ry="5" />
      <ellipse cx="12" cy="12" rx="4.5" ry="2.2" />
    </svg>
  ),
  bowl: (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      className="w-7 h-7"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M4 9h16c0 5-3.5 8.5-8 8.5S4 14 4 9zm5 8.5l-.5 2h7l-.5-2"
      />
    </svg>
  ),
  bottle: (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      className="w-7 h-7"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M10 3h4v4l2.5 3.5V19a2 2 0 01-2 2h-5a2 2 0 01-2-2v-8.5L10 7V3z"
      />
    </svg>
  ),
  lidded: (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      className="w-7 h-7"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 4v2M7 9a5 5 0 0110 0H7zm-1 0h12v7a4 4 0 01-4 4h-4a4 4 0 01-4-4V9z"
      />
    </svg>
  ),
  teapot: (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      className="w-7 h-7"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M11 5h2m-5 3h8a4.5 4.5 0 014.5 4.5v2a4.5 4.5 0 01-4.5 4.5H8a4.5 4.5 0 01-4.5-4.5v-2A4.5 4.5 0 018 8zm8 2.5h2.5a2 2 0 010 4H16M3.5 11.5L2 9.5"
      />
    </svg>
  ),
  planter: (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      className="w-7 h-7"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M5 7h14l-1.5 11.5a1.5 1.5 0 01-1.5 1.5H8a1.5 1.5 0 01-1.5-1.5L5 7zm-1 0h16"
      />
    </svg>
  ),
  donabe: (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      className="w-7 h-7"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 5v1.5M6.5 10.5a5.5 5.5 0 0111 0H6.5zm-1.5 0h14v4a4.5 4.5 0 01-4.5 4.5h-5A4.5 4.5 0 015 14.5v-4zm-2 2h2m14 0h2"
      />
    </svg>
  ),
}

export default async function CategoryStrip() {
  const tHome = await getTranslations('home.categories')
  const tCategories = await getTranslations('products.categories')
  const locale = await getLocale()

  return (
    <section className="py-12 px-4 sm:px-6 lg:px-8 bg-[#faf7f2] dark:bg-[#161412] border-t border-stone-200 dark:border-stone-800">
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
            className="inline-flex items-center justify-center self-start sm:self-auto px-5 py-2.5 rounded-md border border-stone-900 dark:border-stone-300 text-stone-900 dark:text-stone-100 text-sm font-medium hover:bg-stone-900 hover:text-white dark:hover:bg-stone-100 dark:hover:text-stone-900 transition-colors"
          >
            {tHome('viewAll')}
          </IntentLink>
        </div>

        <div className="flex flex-nowrap overflow-x-auto snap-x scroll-pl-4 gap-3 -mx-4 px-4 pb-2 sm:mx-0 sm:px-0 sm:pb-0 sm:grid sm:grid-cols-5 lg:grid-cols-9 no-scrollbar">
          {PRODUCT_CATEGORIES.map((category) => (
            <IntentLink
              key={category}
              href={`/${locale}/products?category=${category}`}
              className="group w-28 shrink-0 snap-start sm:w-auto flex flex-col items-center justify-center gap-2 rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1b1815] px-3 py-4 text-center text-xs sm:text-sm font-medium text-stone-800 dark:text-stone-200 hover:border-[#9A4D2A] dark:hover:border-[#d47b52] hover:text-[#9A4D2A] dark:hover:text-[#d47b52] transition-colors"
            >
              <span className="text-stone-600 dark:text-stone-400 group-hover:text-[#9A4D2A] dark:group-hover:text-[#d47b52] transition-colors">
                {CATEGORY_ICONS[category]}
              </span>
              <span>{productCategoryLabel(tCategories, category)}</span>
            </IntentLink>
          ))}
        </div>
      </div>
    </section>
  )
}
