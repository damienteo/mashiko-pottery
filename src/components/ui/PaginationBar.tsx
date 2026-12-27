'use client'

export type PaginationBarProps = {
  page: number
  totalPages: number
  total?: number
  limit: number
  onChangePage: (page: number) => void
  prevLabel: string
  nextLabel: string
  showingLabel?: string
  ariaLabel?: string
}

export function getPageItems(
  current: number,
  totalPages: number
): (number | 'ellipsis')[] {
  if (totalPages <= 1) return totalPages === 1 ? [1] : []
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1)
  }

  const items: (number | 'ellipsis')[] = [1]
  const start = Math.max(2, current - 1)
  const end = Math.min(totalPages - 1, current + 1)

  if (start > 2) items.push('ellipsis')
  for (let p = start; p <= end; p++) {
    items.push(p)
  }
  if (end < totalPages - 1) items.push('ellipsis')
  items.push(totalPages)

  return items
}

export default function PaginationBar({
  page,
  totalPages,
  total,
  onChangePage,
  prevLabel,
  nextLabel,
  showingLabel,
  ariaLabel = 'Pagination',
}: PaginationBarProps) {
  if (totalPages <= 1) return null

  const items = getPageItems(page, totalPages)

  return (
    <nav
      aria-label={ariaLabel}
      className="mt-8 pt-6 border-t border-stone-200 dark:border-stone-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm"
    >
      {showingLabel && typeof total === 'number' && total > 0 ? (
        <p className="text-stone-600 dark:text-stone-400 tabular-nums">
          {showingLabel}
        </p>
      ) : (
        <span />
      )}

      <div className="flex flex-wrap items-center justify-center gap-1 sm:gap-1.5">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onChangePage(page - 1)}
          className="inline-flex items-center justify-center min-h-10 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#1b1815] px-2.5 sm:px-3.5 py-1.5 font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
        >
          {prevLabel}
        </button>

        {items.map((item, idx) =>
          item === 'ellipsis' ? (
            <span
              key={`ellipsis-${idx}`}
              aria-hidden="true"
              className="inline-flex items-center justify-center min-h-10 px-1.5 sm:px-2 py-1 text-stone-400 dark:text-stone-500 select-none"
            >
              …
            </span>
          ) : (
            <button
              key={item}
              type="button"
              aria-current={item === page ? 'page' : undefined}
              onClick={() => {
                if (item !== page) onChangePage(item)
              }}
              className={
                item === page
                  ? 'inline-flex items-center justify-center min-w-9 sm:min-w-10 min-h-10 rounded-md border border-stone-900 dark:border-stone-100 bg-stone-900 dark:bg-stone-100 px-2 sm:px-3 py-1.5 font-semibold text-white dark:text-stone-900 tabular-nums'
                  : 'inline-flex items-center justify-center min-w-9 sm:min-w-10 min-h-10 rounded-md border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1b1815] px-2 sm:px-3 py-1.5 font-medium text-stone-700 dark:text-stone-300 hover:border-stone-400 dark:hover:border-stone-600 transition-colors tabular-nums cursor-pointer'
              }
            >
              {item}
            </button>
          )
        )}

        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onChangePage(page + 1)}
          className="inline-flex items-center justify-center min-h-10 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#1b1815] px-2.5 sm:px-3.5 py-1.5 font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
        >
          {nextLabel}
        </button>
      </div>
    </nav>
  )
}
