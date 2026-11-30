import { NextResponse } from 'next/server'
import { Prisma } from '@/generated/prisma/client'
import { prisma } from '@/lib/prisma'
import { requireSellerPotter } from '@/lib/auth/apiAuth'
import { handleApiError } from '@/lib/api/apiRoute'
import { whereJsonLocaleContains } from '@/lib/catalog/jsonLocale'
import { serializeProduct } from '@/lib/catalog/serialize'

const ALLOWED_SORT_FIELDS = new Set([
  'createdAt',
  'updatedAt',
  'price',
  'stock',
])

export async function GET(req: Request) {
  try {
    const { potter } = await requireSellerPotter()

    const { searchParams } = new URL(req.url)
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1)
    const pageSize = Math.min(
      100,
      Math.max(1, parseInt(searchParams.get('pageSize') || '20', 10) || 20)
    )
    const category = searchParams.get('category')
    const title = searchParams.get('title')
    const rawSort = searchParams.get('sort') || 'createdAt'
    const sort = ALLOWED_SORT_FIELDS.has(rawSort) ? rawSort : 'createdAt'
    const order: Prisma.SortOrder =
      (searchParams.get('order') || 'desc').toLowerCase() === 'asc'
        ? 'asc'
        : 'desc'

    const whereClause: Prisma.ProductWhereInput = {
      potterId: potter.id,
      ...(category ? { category } : {}),
      ...(title
        ? whereJsonLocaleContains('title', title, { mode: 'insensitive' })
        : {}),
    }

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where: whereClause,
        orderBy: { [sort]: order },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.product.count({ where: whereClause }),
    ])

    return NextResponse.json({
      products: products.map((product) => serializeProduct(product)),
      pagination: {
        total,
        page,
        pageSize,
        totalPages: Math.ceil(total / pageSize),
      },
    })
  } catch (err) {
    return handleApiError(
      err,
      'Failed to fetch seller products',
      'Error fetching seller products:'
    )
  }
}
