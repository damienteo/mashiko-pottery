import { revalidatePath, revalidateTag } from 'next/cache'
import { routing } from '@/i18n/routing'

export interface RevalidateCatalogOptions {
  productId?: number
  potterId?: number
}

/**
 * Invalidates cached catalog data and ISR-prerendered pages across all locales
 * whenever products or potters are created, updated, deleted, or purchased.
 */
export function revalidateCatalog(
  options: RevalidateCatalogOptions = {}
): void {
  try {
    revalidateTag('catalog', 'max')
    revalidateTag('fair-map', 'max')
    if (options.productId !== undefined) {
      revalidateTag('catalog-products', 'max')
    }
    if (options.potterId !== undefined) {
      revalidateTag('catalog-potters', 'max')
    }

    for (const locale of routing.locales) {
      revalidatePath(`/${locale}`)
      revalidatePath(`/${locale}/products`)
      revalidatePath(`/${locale}/potters`)
      revalidatePath(`/${locale}/fair-map`)
      if (options.productId !== undefined) {
        revalidatePath(`/${locale}/products/${options.productId}`)
      }
      if (options.potterId !== undefined) {
        revalidatePath(`/${locale}/potters/${options.potterId}`)
      }
    }
  } catch {
    // No-op when called outside a Next.js request/cache store (e.g., unit tests).
  }
}
