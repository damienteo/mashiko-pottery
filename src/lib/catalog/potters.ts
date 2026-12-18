import { unstable_cache } from 'next/cache'
import { Prisma } from '@/generated/prisma/client'
import { prisma } from '@/lib/prisma'
import type { Pagination, PotterFilters } from '@/types/common'
import type { Potter } from '@/types/potter'
import { isProductionBuild, withCatalogGuard } from './guard'
import { whereJsonLocaleContains } from './jsonLocale'
import { serializePotter, serializeProduct } from './serialize'
import { selectFeaturedPotters } from './featuredSelection'

export type PotterListQuery = {
  page?: number
  limit?: number
  name?: string | null
  style?: string | null
  active?: boolean | null
  includeProducts?: boolean
  includeDrafts?: boolean
}

export type PotterListResult = {
  potters: Potter[]
  filters: PotterFilters
  pagination: Pagination
}

function buildWhere(query: PotterListQuery): Prisma.PotterWhereInput {
  const whereClause: Prisma.PotterWhereInput = {}
  if (!query.includeDrafts) {
    whereClause.isDraft = false
  }
  if (query.name) {
    whereClause.name = {
      path: ['en'],
      string_contains: query.name,
    }
  }
  if (query.style) {
    Object.assign(whereClause, whereJsonLocaleContains('style', query.style))
  }
  if (query.active === true) {
    whereClause.active = true
  } else if (query.active === false) {
    whereClause.active = false
  }
  return whereClause
}

export function emptyPotterList(query: PotterListQuery): PotterListResult {
  const page = Math.max(1, query.page ?? 1)
  const limit = Math.min(Math.max(1, query.limit ?? 10), 100)
  return {
    potters: [],
    filters: {
      name: query.name ?? null,
      style: query.style ?? null,
      active: query.active ?? null,
    },
    pagination: {
      page,
      limit,
      total: 0,
      totalPages: 1,
    },
  }
}

export async function listPotters(
  query: PotterListQuery = {}
): Promise<PotterListResult> {
  const page = Math.max(1, query.page ?? 1)
  const limit = Math.min(Math.max(1, query.limit ?? 10), 100)
  const skip = (page - 1) * limit
  const whereClause = buildWhere(query)

  const [rows, total] = await Promise.all([
    prisma.potter.findMany({
      where: whereClause,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        ...(query.includeProducts === false
          ? {}
          : {
              products: query.includeDrafts
                ? true
                : { where: { isDraft: false } },
            }),
        _count: {
          select: {
            products: { where: { isDraft: false, stock: { gt: 0 } } },
          },
        },
      },
    }),
    prisma.potter.count({ where: whereClause }),
  ])

  return {
    potters: rows.map((row) => {
      const potter = serializePotter(row)
      const count = (row as { _count?: { products?: number } })._count?.products
      const base =
        typeof count === 'number' ? { ...potter, inStockCount: count } : potter
      const productRows = (row as { products?: Record<string, unknown>[] })
        .products
      if (!productRows) return base
      return {
        ...base,
        products: productRows.map((product) => serializeProduct(product)),
      } as Potter
    }),
    filters: {
      name: query.name ?? null,
      style: query.style ?? null,
      active: query.active ?? null,
    },
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  }
}

export async function getPotterById(
  id: number,
  options?: { includeDrafts?: boolean }
): Promise<Potter | null> {
  const includeDrafts = options?.includeDrafts === true
  const row = await prisma.potter.findUnique({
    where: { id },
    include: {
      products: includeDrafts ? true : { where: { isDraft: false } },
    },
  })
  if (!row || (!includeDrafts && row.isDraft)) return null
  const potter = serializePotter(row)
  const productRows = (row as { products?: Record<string, unknown>[] }).products
  if (!productRows) return potter
  return {
    ...potter,
    products: productRows.map((product) => serializeProduct(product)),
  } as Potter
}

export async function listPotterIds(): Promise<number[]> {
  const rows = await prisma.potter.findMany({
    where: { isDraft: false },
    select: { id: true },
    orderBy: { id: 'asc' },
  })
  return rows.map((row) => row.id)
}

export async function safeListPotterIds(): Promise<number[]> {
  try {
    return await withCatalogGuard(() => listPotterIds())
  } catch (error) {
    if (!isProductionBuild()) throw error
    return []
  }
}

export const getCachedPotterList = unstable_cache(
  async (key: string) => {
    const query = JSON.parse(key) as PotterListQuery
    return listPotters(query)
  },
  ['public-potter-list'],
  { revalidate: false, tags: ['catalog', 'catalog-potters'] }
)

export function getCachedPotterById(id: number): Promise<Potter | null> {
  return unstable_cache(
    async () => getPotterById(id),
    ['public-potter-by-id', String(id)],
    { revalidate: false, tags: ['catalog', `potter-${id}`] }
  )()
}

export async function listFeaturedPotters(limit = 3): Promise<Potter[]> {
  const rows = await prisma.potter.findMany({
    where: {
      active: true,
      isDraft: false,
      products: { some: { isDraft: false, stock: { gt: 0 } } },
    },
    include: {
      _count: {
        select: {
          products: { where: { isDraft: false, stock: { gt: 0 } } },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
    take: 15,
  })
  return selectFeaturedPotters(
    rows.map((row) => ({
      ...serializePotter(row),
      inStockCount: row._count.products,
    })),
    limit
  )
}

export const getCachedFeaturedPotters = unstable_cache(
  async (limit = 3) => listFeaturedPotters(limit),
  ['public-featured-potters'],
  { revalidate: false, tags: ['catalog', 'catalog-potters'] }
)
