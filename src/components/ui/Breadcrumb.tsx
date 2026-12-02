import IntentLink from '@/components/ui/IntentLink'

export interface BreadcrumbItem {
  label: string
  href?: string
}

export default function Breadcrumb({
  items,
  className = '',
}: {
  items: BreadcrumbItem[]
  className?: string
}) {
  if (items.length === 0) return null

  return (
    <nav
      aria-label="Breadcrumb"
      className={`text-xs sm:text-sm text-stone-500 dark:text-stone-400 ${className}`.trim()}
    >
      <ol className="flex flex-wrap items-center gap-1.5">
        {items.map((item, idx) => {
          const isLast = idx === items.length - 1
          return (
            <li
              key={`${item.label}-${idx}`}
              className="inline-flex items-center gap-1.5"
            >
              {idx > 0 && (
                <span
                  aria-hidden="true"
                  className="text-stone-400 dark:text-stone-600"
                >
                  /
                </span>
              )}
              {item.href && !isLast ? (
                <IntentLink
                  href={item.href}
                  className="hover:text-[#9A4D2A] dark:hover:text-[#d47b52] transition-colors"
                >
                  {item.label}
                </IntentLink>
              ) : (
                <span
                  className={
                    isLast
                      ? 'text-stone-800 dark:text-stone-200 font-medium'
                      : undefined
                  }
                  aria-current={isLast ? 'page' : undefined}
                >
                  {item.label}
                </span>
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
