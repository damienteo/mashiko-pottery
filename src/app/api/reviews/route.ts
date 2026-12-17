import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuthUser } from '@/lib/auth/apiAuth'
import { handleApiError, parseJsonBody } from '@/lib/api/apiRoute'
import { jsonErrorResponse } from '@/lib/errors/jsonErrorResponse'
import { revalidateCatalog } from '@/lib/catalog/revalidate'

export async function GET(req: NextRequest) {
  try {
    const productId = Number(req.nextUrl.searchParams.get('productId'))
    if (!Number.isInteger(productId) || productId <= 0) {
      return jsonErrorResponse('Valid productId is required', 400)
    }

    const rows = await prisma.review.findMany({
      where: { productId, isDraft: false },
      include: {
        reviewer: { select: { firstName: true, lastName: true } },
      },
      orderBy: { createdAt: 'desc' },
    })

    const reviews = rows.map((row) => ({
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

    return NextResponse.json(
      { reviews, count, averageRating },
      {
        status: 200,
        headers: {
          'Cache-Control':
            'public, s-maxage=3600, stale-while-revalidate=86400',
        },
      }
    )
  } catch (err) {
    return handleApiError(
      err,
      'Failed to fetch reviews',
      'Error fetching reviews:'
    )
  }
}

interface ReviewBody {
  productId?: unknown
  rating?: unknown
  comment?: unknown
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuthUser()
    const body = await parseJsonBody<ReviewBody>(req)
    const productId = Number(body.productId)
    const rating = Number(body.rating)
    const comment = typeof body.comment === 'string' ? body.comment.trim() : ''

    if (!Number.isInteger(productId) || productId <= 0) {
      return jsonErrorResponse('Valid productId is required', 400)
    }
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return jsonErrorResponse('Rating must be between 1 and 5', 400)
    }
    if (comment.length < 3) {
      return jsonErrorResponse('Comment must be at least 3 characters', 400)
    }
    if (comment.length > 2000) {
      return jsonErrorResponse('Comment must be at most 2000 characters', 400)
    }

    const productExists = await prisma.product.findFirst({
      where: { id: productId, isDraft: false },
      select: { id: true },
    })
    if (!productExists) {
      return jsonErrorResponse('Product not found', 404)
    }

    const created = await prisma.review.create({
      data: {
        reviewerId: user.id,
        productId,
        rating,
        comment,
      },
      include: {
        reviewer: { select: { firstName: true, lastName: true } },
      },
    })

    revalidateCatalog({ productId })

    return NextResponse.json(
      {
        id: created.id,
        rating: created.rating,
        comment: created.comment ?? '',
        reviewerName:
          `${created.reviewer.firstName} ${created.reviewer.lastName}`.trim() ||
          'Collector',
        createdAt: created.createdAt.toISOString(),
      },
      { status: 201 }
    )
  } catch (err) {
    return handleApiError(
      err,
      'Failed to submit review',
      'Error creating review:'
    )
  }
}
