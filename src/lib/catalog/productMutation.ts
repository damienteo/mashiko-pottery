const ALLOWED_SELLER_PRODUCT_FIELDS = [
  'title',
  'description',
  'price',
  'stock',
  'category',
  'tags',
  'mainImage',
  'photos',
  'weight',
  'lengthCm',
  'widthCm',
  'heightCm',
  'leadTimeDays',
  'isDraft',
] as const

/**
 * Picks only seller-editable product columns, preventing mass-assignment of
 * `id`, `potterId`, `createdAt`, `updatedAt`, or nested Prisma relation writes.
 */
export function pickSellerProductFields(
  input: Record<string, unknown>
): Record<string, unknown> {
  const safe: Record<string, unknown> = {}
  for (const field of ALLOWED_SELLER_PRODUCT_FIELDS) {
    if (field in input && input[field] !== undefined) {
      safe[field] = input[field]
    }
  }
  return safe
}
