import { revalidatePath, revalidateTag } from 'next/cache'
import { routing } from '@/i18n/routing'

export interface RevalidateCatalogOptions {
  productId?: number
  potterId?: number
}

/**
 * Invalidates cached catalog data and ISR-prerendered pages across all locales
 * whenever products, potters, or reviews are created, updated, deleted, or purchased.
 *
 * Uses per-item tags (`product-${id}`, `potter-${id}`, `product-reviews-${id}`)
 * when specific IDs are provided so single-item mutations do not bust unrelated
 * cached detail pages.
 */
export function revalidateCatalog(
  options: RevalidateCatalogOptions = {}
): void {
  try {
    const hasProduct = options.productId !== undefined
    const hasPotter = options.potterId !== undefined

    if (!hasProduct && !hasPotter) {
      revalidateTag('catalog', 'max')
      revalidateTag('fair-map', 'max')
      revalidatePath('/sitemap.xml')
    } else {
      if (hasProduct) {
        revalidateTag(`product-${options.productId}`, 'max')
        revalidateTag(`product-reviews-${options.productId}`, 'max')
        revalidateTag('catalog-products', 'max')
        revalidateTag('fair-map', 'max')
      }
      if (hasPotter) {
        revalidateTag(`potter-${options.potterId}`, 'max')
        revalidateTag('catalog-potters', 'max')
        revalidateTag('fair-map', 'max')
        revalidatePath('/sitemap.xml')
      }
    }

    for (const locale of routing.locales) {
      revalidatePath(`/${locale}`)
      revalidatePath(`/${locale}/products`)
      revalidatePath(`/${locale}/potters`)
      revalidatePath(`/${locale}/fair-map`)
      if (hasProduct) {
        revalidatePath(`/${locale}/products/${options.productId}`)
      }
      if (hasPotter) {
        revalidatePath(`/${locale}/potters/${options.potterId}`)
      }
    }
  } catch {
    // No-op when called outside a Next.js request/cache store (e.g., unit tests).
  }
}
