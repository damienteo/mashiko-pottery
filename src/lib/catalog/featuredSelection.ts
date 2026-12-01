import type { Potter } from '@/types/potter'
import type { Product } from '@/types/product'

export type FeaturedPotterCandidate = Potter & {
  inStockCount?: number
}

export function productRichnessScore(product: Product): number {
  let score = 0
  if (product.mainImage?.trim()) score += 2
  if (Array.isArray(product.photos) && product.photos.length > 0) score += 1
  if (
    typeof product.weight === 'number' ||
    typeof product.heightCm === 'number'
  )
    score += 1
  if (product.description?.en?.trim() && product.description?.ja?.trim())
    score += 1
  return score
}

/**
 * Selects up to `limit` featured products for the Home page:
 * 1. Eligible: non-draft, in-stock (`stock > 0`), and has a `mainImage`.
 * 2. Ordered by listing richness then recency.
 * 3. Diversifies across both `potterId` and `category` first, then `potterId`,
 *    then falls back to any remaining eligible items.
 */
export function selectFeaturedProducts(
  candidates: Product[],
  limit = 3
): Product[] {
  const eligible = candidates
    .filter(
      (p) => !p.isDraft && (p.stock ?? 0) > 0 && Boolean(p.mainImage?.trim())
    )
    .sort((a, b) => {
      const scoreDiff = productRichnessScore(b) - productRichnessScore(a)
      if (scoreDiff !== 0) return scoreDiff
      return String(b.createdAt ?? '').localeCompare(String(a.createdAt ?? ''))
    })

  const picked: Product[] = []
  const pickedIds = new Set<number>()
  const usedPotters = new Set<number>()
  const usedCategories = new Set<string>()

  const pick = (p: Product) => {
    picked.push(p)
    pickedIds.add(p.id)
    usedPotters.add(p.potterId)
    const cat = p.category?.trim().toLowerCase()
    if (cat) usedCategories.add(cat)
  }

  // Pass 1: distinct potter AND distinct category
  for (const p of eligible) {
    if (picked.length >= limit) break
    const cat = p.category?.trim().toLowerCase() ?? ''
    if (!usedPotters.has(p.potterId) && (!cat || !usedCategories.has(cat))) {
      pick(p)
    }
  }

  // Pass 2: distinct potter (allow repeated category if needed)
  for (const p of eligible) {
    if (picked.length >= limit) break
    if (!pickedIds.has(p.id) && !usedPotters.has(p.potterId)) {
      pick(p)
    }
  }

  // Pass 3: fill remaining slots
  for (const p of eligible) {
    if (picked.length >= limit) break
    if (!pickedIds.has(p.id)) {
      pick(p)
    }
  }

  return picked
}

/**
 * Selects up to `limit` spotlighted potters for the Home page:
 * 1. Eligible: active, non-draft, and has at least 1 in-stock product.
 * 2. Ordered by having a profile image, in-stock product count, then recency.
 * 3. Diversifies across potter styles before filling remaining slots.
 */
export function selectFeaturedPotters(
  candidates: FeaturedPotterCandidate[],
  limit = 3
): Potter[] {
  const eligible = candidates
    .filter(
      (p) => p.active !== false && !p.isDraft && (p.inStockCount ?? 1) > 0
    )
    .sort((a, b) => {
      const imgDiff =
        Number(Boolean(b.imageUrl?.trim())) -
        Number(Boolean(a.imageUrl?.trim()))
      if (imgDiff !== 0) return imgDiff
      const countDiff = (b.inStockCount ?? 0) - (a.inStockCount ?? 0)
      if (countDiff !== 0) return countDiff
      return String(b.createdAt ?? '').localeCompare(String(a.createdAt ?? ''))
    })

  const picked: Potter[] = []
  const pickedIds = new Set<number>()
  const usedStyles = new Set<string>()

  const getStyleKey = (p: Potter) =>
    (p.style?.en || p.style?.ja || p.style?.zh || '').trim().toLowerCase()

  for (const p of eligible) {
    if (picked.length >= limit) break
    const styleKey = getStyleKey(p)
    if (!styleKey || !usedStyles.has(styleKey)) {
      picked.push(p)
      pickedIds.add(p.id)
      if (styleKey) usedStyles.add(styleKey)
    }
  }

  for (const p of eligible) {
    if (picked.length >= limit) break
    if (!pickedIds.has(p.id)) {
      picked.push(p)
      pickedIds.add(p.id)
    }
  }

  return picked
}
