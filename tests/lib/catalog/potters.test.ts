const potterFindMany = jest.fn()
const potterCount = jest.fn()
const potterFindUnique = jest.fn()

jest.mock('@/lib/prisma', () => ({
  prisma: {
    potter: {
      findMany: (...args: unknown[]) => potterFindMany(...args),
      count: (...args: unknown[]) => potterCount(...args),
      findUnique: (...args: unknown[]) => potterFindUnique(...args),
    },
  },
}))

jest.mock('next/cache', () => ({
  unstable_cache: <T extends (...args: never[]) => unknown>(fn: T) => fn,
}))

import { getPotterById, listPotters } from '@/lib/catalog/potters'

function lastArgs() {
  return potterFindMany.mock.calls[0][0] as {
    where: Record<string, unknown>
    orderBy: unknown
    skip: number
    take: number
    include: unknown
  }
}

describe('listPotters query parity with the former GET /api/potters handler', () => {
  beforeEach(() => {
    potterFindMany.mockReset()
    potterCount.mockReset()
    potterFindUnique.mockReset()
    potterFindMany.mockResolvedValue([])
    potterCount.mockResolvedValue(0)
  })

  it('searches name.en', async () => {
    await listPotters({ name: 'Kenji' })
    expect(lastArgs().where).toEqual({
      isDraft: false,
      name: { path: ['en'], string_contains: 'Kenji' },
    })
  })

  it('filters by style and active', async () => {
    await listPotters({ style: 'mashiko', active: true })
    expect(lastArgs().where).toEqual({
      isDraft: false,
      OR: [
        { style: { path: ['en'], string_contains: 'mashiko' } },
        { style: { path: ['ja'], string_contains: 'mashiko' } },
        { style: { path: ['zh'], string_contains: 'mashiko' } },
      ],
      active: true,
    })
  })

  it('hides draft potters by default while not hiding inactive non-draft potters', async () => {
    await listPotters({})
    expect(lastArgs().where).toEqual({ isDraft: false })
  })

  it('returns null from getPotterById when potter is a draft unless includeDrafts is true', async () => {
    potterFindUnique.mockResolvedValue({
      id: 1,
      name: { en: 'Draft Potter' },
      isDraft: true,
      active: false,
      photos: [],
      products: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    })
    expect(await getPotterById(1)).toBeNull()
    expect(await getPotterById(1, { includeDrafts: true })).toMatchObject({
      id: 1,
      isDraft: true,
    })
  })

  it('paginates, includes non-draft products, and orders by createdAt desc', async () => {
    potterCount.mockResolvedValue(5)
    const result = await listPotters({ page: 1, limit: 2 })
    const args = lastArgs()
    expect(args.skip).toBe(0)
    expect(args.take).toBe(2)
    expect(args.orderBy).toEqual({ createdAt: 'desc' })
    expect(args.include).toEqual({
      products: { where: { isDraft: false } },
      _count: {
        select: {
          products: {
            where: {
              isDraft: false,
              stock: { gt: 0 },
            },
          },
        },
      },
    })
    expect(potterCount).toHaveBeenCalledWith({ where: args.where })
    expect(result.pagination).toEqual({
      page: 1,
      limit: 2,
      total: 5,
      totalPages: 3,
    })
  })
})
