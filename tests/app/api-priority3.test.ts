/**
 * @jest-environment node
 */
import { NextRequest } from 'next/server'

const mockFavoriteFindFirst = jest.fn()
const mockFavoriteCreate = jest.fn()
const mockFavoriteDelete = jest.fn()
const mockReviewFindMany = jest.fn()
const mockReviewCreate = jest.fn()
const mockPromoFindUnique = jest.fn()

jest.mock('@/lib/prisma', () => ({
  prisma: {
    favorite: {
      findFirst: (...args: unknown[]) => mockFavoriteFindFirst(...args),
      findMany: jest.fn().mockResolvedValue([]),
      create: (...args: unknown[]) => mockFavoriteCreate(...args),
      delete: (...args: unknown[]) => mockFavoriteDelete(...args),
    },
    review: {
      findMany: (...args: unknown[]) => mockReviewFindMany(...args),
      create: (...args: unknown[]) => mockReviewCreate(...args),
    },
    promoCode: {
      findUnique: (...args: unknown[]) => mockPromoFindUnique(...args),
    },
  },
}))

jest.mock('@/lib/catalog/revalidate', () => ({
  revalidateCatalog: jest.fn(),
}))

jest.mock('@/lib/supabase/server', () => ({
  createClient: async () => ({
    auth: {
      getUser: async () => ({
        data: { user: { id: 'user-1', email: 'buyer@example.com' } },
        error: null,
      }),
    },
  }),
}))

import { POST as toggleFavorite } from '@/app/api/favorites/route'
import {
  GET as getReviews,
  POST as createReview,
} from '@/app/api/reviews/route'
import { POST as validatePromo } from '@/app/api/promo/validate/route'
import { calculateShippingFee } from '@/lib/payments/config'

describe('POST /api/favorites', () => {
  beforeEach(() => jest.clearAllMocks())

  it('adds a favorite when not yet saved and removes it on second toggle', async () => {
    mockFavoriteFindFirst.mockResolvedValueOnce(null)
    mockFavoriteCreate.mockResolvedValueOnce({ id: 1 })

    const req1 = new NextRequest('http://localhost/api/favorites', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productId: 12 }),
    })
    const res1 = await toggleFavorite(req1)
    expect(res1.status).toBe(201)
    expect(await res1.json()).toEqual({ favorited: true })

    mockFavoriteFindFirst.mockResolvedValueOnce({ id: 1 })
    const req2 = new NextRequest('http://localhost/api/favorites', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productId: 12 }),
    })
    const res2 = await toggleFavorite(req2)
    expect(res2.status).toBe(200)
    expect(await res2.json()).toEqual({ favorited: false })
  })
})

describe('GET & POST /api/reviews', () => {
  beforeEach(() => jest.clearAllMocks())

  it('computes averageRating from published reviews', async () => {
    mockReviewFindMany.mockResolvedValue([
      {
        id: 1,
        rating: 5,
        comment: 'Beautiful glaze!',
        createdAt: new Date('2026-12-01T00:00:00Z'),
        reviewer: { firstName: 'Ken', lastName: 'Tanaka' },
      },
      {
        id: 2,
        rating: 4,
        comment: 'Well packed.',
        createdAt: new Date('2026-12-01T00:00:00Z'),
        reviewer: { firstName: 'Mei', lastName: '' },
      },
    ])

    const req = new NextRequest('http://localhost/api/reviews?productId=5')
    const res = await getReviews(req)
    expect(res.status).toBe(200)
    const json = (await res.json()) as { count: number; averageRating: number }
    expect(json.count).toBe(2)
    expect(json.averageRating).toBe(4.5)
  })

  it('validates rating range on POST /api/reviews', async () => {
    const req = new NextRequest('http://localhost/api/reviews', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productId: 5, rating: 7, comment: 'Too high' }),
    })
    const res = await createReview(req)
    expect(res.status).toBe(400)
    expect(mockReviewCreate).not.toHaveBeenCalled()
  })
})

describe('POST /api/promo/validate & international shipping', () => {
  beforeEach(() => jest.clearAllMocks())

  it('applies percentage promo codes accurately', async () => {
    mockPromoFindUnique.mockResolvedValue({
      code: 'MASHIKO10',
      discount: 10,
      isPercent: true,
      active: true,
      isDraft: false,
      startsAt: null,
      expiresAt: null,
      usageLimit: 100,
      usedCount: 5,
    })

    const req = new NextRequest('http://localhost/api/promo/validate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: 'mashiko10', subtotal: 12000 }),
    })
    const res = await validatePromo(req)
    expect(res.status).toBe(200)
    expect(await res.json()).toMatchObject({
      valid: true,
      code: 'MASHIKO10',
      discountAmount: 1200,
    })
  })

  it('adds regional surcharges for asia and international shipping', () => {
    expect(calculateShippingFee(25000, 'standard', 'domestic')).toBe(0)
    expect(calculateShippingFee(25000, 'standard', 'asia')).toBe(3000)
    expect(calculateShippingFee(25000, 'express', 'international')).toBe(5000)
  })
})
