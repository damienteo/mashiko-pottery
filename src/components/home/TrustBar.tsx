import { getTranslations } from 'next-intl/server'

const TRUST_ITEMS = [
  {
    key: 'direct',
    icon: (
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.6}
        className="w-5 h-5"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M3 10.5L12 3l9 7.5M5.25 9.75V20.25h13.5V9.75M9.75 20.25v-6h4.5v6"
        />
      </svg>
    ),
  },
  {
    key: 'shipping',
    icon: (
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.6}
        className="w-5 h-5"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M21 8.25l-9-5.25-9 5.25m18 0l-9 5.25m9-5.25v7.5l-9 5.25m0-7.5L3 8.25m9 5.25v7.5M3 8.25v7.5l9 5.25"
        />
      </svg>
    ),
  },
  {
    key: 'authentic',
    icon: (
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.6}
        className="w-5 h-5"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M12 3.75c2.25 2.7 3.75 5.1 3.75 7.5a3.75 3.75 0 11-7.5 0c0-2.4 1.5-4.8 3.75-7.5zM6.75 18.75h10.5"
        />
      </svg>
    ),
  },
  {
    key: 'guarantee',
    icon: (
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.6}
        className="w-5 h-5"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M12 3l7.5 3v5.25c0 4.65-3.15 8.85-7.5 9.75-4.35-.9-7.5-5.1-7.5-9.75V6L12 3zm-2.25 9.75l1.5 1.5 3.75-3.75"
        />
      </svg>
    ),
  },
] as const

export default async function TrustBar() {
  const t = await getTranslations('home.trust')

  return (
    <section
      aria-label="Storefront guarantees"
      className="bg-white dark:bg-[#1b1815] border-b border-stone-200 dark:border-stone-800"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {TRUST_ITEMS.map((item) => (
            <div key={item.key} className="flex items-start gap-3">
              <div className="mt-0.5 flex-shrink-0 rounded-full bg-stone-100 dark:bg-[#24201c] border border-stone-200 dark:border-stone-800 p-2 text-[#9A4D2A] dark:text-[#d47b52]">
                {item.icon}
              </div>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-semibold text-stone-900 dark:text-stone-100 leading-snug">
                  {t(`${item.key}.title`)}
                </p>
                <p className="text-xs text-stone-600 dark:text-stone-400 leading-snug mt-0.5">
                  {t(`${item.key}.detail`)}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
