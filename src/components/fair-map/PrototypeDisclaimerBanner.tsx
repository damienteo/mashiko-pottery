import { useTranslations } from 'next-intl'

/**
 * Unified, persistent, non-dismissible legal & demo-storefront disclaimer banner
 * displayed at the top of /fair-map across all locales (JA / EN / ZH).
 */
export default function PrototypeDisclaimerBanner() {
  const t = useTranslations('fairMap')

  return (
    <aside
      role="region"
      aria-label={t('disclaimerBadge')}
      data-testid="fair-map-disclaimer"
      className="bg-amber-50 dark:bg-amber-950/50 border-b border-amber-300/80 dark:border-amber-800/70 text-amber-950 dark:text-amber-100"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex items-start gap-3">
        <span
          aria-hidden="true"
          className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-amber-200 dark:bg-amber-800/80 text-amber-900 dark:text-amber-100"
        >
          <svg
            className="h-3.5 w-3.5"
            viewBox="0 0 20 20"
            fill="currentColor"
            aria-hidden="true"
          >
            <path
              fillRule="evenodd"
              d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495zM10 6a.75.75 0 01.75.75v3.5a.75.75 0 01-1.5 0v-3.5A.75.75 0 0110 6zm0 9a1 1 0 100-2 1 1 0 000 2z"
              clipRule="evenodd"
            />
          </svg>
        </span>
        <p className="text-xs sm:text-sm leading-relaxed">
          <span className="inline-block mr-2 mb-0.5 rounded-full bg-amber-200/90 dark:bg-amber-800/90 px-2 py-0.5 text-[11px] font-semibold tracking-wide uppercase text-amber-950 dark:text-amber-100">
            {t('disclaimerBadge')}
          </span>
          <span>{t('disclaimer')}</span>
        </p>
      </div>
    </aside>
  )
}
