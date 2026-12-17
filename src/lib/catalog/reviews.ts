import { unstable_cache } from 'next/cache'
import { prisma } from '@/lib/prisma'

export interface PublicReviewItem {
  id: number
  rating: number
  comment: string
  reviewerName: string
  createdAt: string
}

export interface ProductReviewsSummary {
  reviews: PublicReviewItem[]
  count: number
  averageRating: number
}

export async function listPublishedProductReviews(
  productId: number
): Promise<ProductReviewsSummary> {
  const rows = await prisma.review.findMany({
    where: { productId, isDraft: false },
    include: {
      reviewer: { select: { firstName: true, lastName: true } },
    },
    orderBy: { createdAt: 'desc' },
  })

  const reviews: PublicReviewItem[] = rows.map((row) => ({
    id: row.id,
    rating: row.rating,
    comment: row.comment ?? '',
    reviewerName:
      `${row.reviewer.firstName} ${row.reviewer.lastName}`.trim() ||
      'Collector',
    createdAt: row.createdAt.toISOString(),
  }))

  const count = reviews.length
  const averageRating =
    count > 0
      ? Number(
          (reviews.reduce((sum, r) => sum + r.rating, 0) / count).toFixed(1)
        )
      : 0

  return { reviews, count, averageRating }
}

export const getCachedProductReviews = unstable_cache(
  async (productId: number) => listPublishedProductReviews(productId),
  ['public-product-reviews'],
  { revalidate: 604800, tags: ['catalog', 'catalog-reviews'] }
)
