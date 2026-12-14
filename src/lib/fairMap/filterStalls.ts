import type { FairStallItem, FairZoneKey } from '@/types/fairMap'
import type { Locale } from '@/types/i18n'
import { localizedText } from '@/lib/catalog/serialize'

export interface FairMapFilters {
  zone: FairZoneKey | 'all'
  style: string
  category: string
}

/**
 * Extracts a short, readable glaze/style label for filter dropdowns and tag pills.
 * Strips long parenthetical descriptions while keeping the core glaze name intact.
 */
export function shortStyleLabel(raw: string): string {
  const trimmed = raw.trim()
  if (!trimmed) return ''
  const idx = trimmed.search(/[（(]/)
  if (idx > 0) {
    const head = trimmed.slice(0, idx).trim()
    if (head.length >= 2) return head
  }
  return trimmed
}

export function extractStyleOptions(
  stalls: readonly FairStallItem[],
  locale: Locale
): { value: string; label: string }[] {
  const seen = new Map<string, string>()

  for (const stall of stalls) {
    const styleVal = stall.potter.style?.en?.trim()
    if (!styleVal) continue
    if (!seen.has(styleVal)) {
      const display = localizedText(stall.potter.style, locale) || styleVal
      seen.set(styleVal, shortStyleLabel(display))
    }
  }

  return Array.from(seen.entries())
    .map(([value, label]) => ({ value, label }))
    .sort((a, b) => a.label.localeCompare(b.label, locale))
}

export function extractCategoryOptions(
  stalls: readonly FairStallItem[],
  orderedCategories: readonly string[]
): string[] {
  const present = new Set<string>()
  for (const stall of stalls) {
    for (const cat of stall.potter.categories) {
      present.add(cat)
    }
  }
  const ordered = orderedCategories.filter((c) => present.has(c))
  const extras = Array.from(present)
    .filter((c) => !orderedCategories.includes(c))
    .sort()
  return [...ordered, ...extras]
}

export function filterFairStalls(
  stalls: readonly FairStallItem[],
  filters: FairMapFilters
): FairStallItem[] {
  return stalls.filter((stall) => {
    if (filters.zone !== 'all' && stall.zoneKey !== filters.zone) {
      return false
    }
    if (filters.style) {
      const styleEn = stall.potter.style?.en?.trim() ?? ''
      if (styleEn !== filters.style) {
        return false
      }
    }
    if (filters.category) {
      if (!stall.potter.categories.includes(filters.category)) {
        return false
      }
    }
    return true
  })
}

/**
 * Returns pottery preview thumbnails for a stall, preferring pieces that match
 * the currently selected pottery form filter when active.
 */
export function getStallPreviewThumbs(
  potter: FairStallItem['potter'],
  activeCategory: string,
  maxCount: number
): string[] {
  if (activeCategory) {
    const matched = potter.categoryThumbs?.[activeCategory]
    if (matched && matched.length > 0) {
      return matched.slice(0, maxCount)
    }
  }
  return potter.thumbPhotos.slice(0, maxCount)
}
