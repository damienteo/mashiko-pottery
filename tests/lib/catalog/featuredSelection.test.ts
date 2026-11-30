import {
  selectFeaturedPotters,
  selectFeaturedProducts,
  type FeaturedPotterCandidate,
} from '@/lib/catalog/featuredSelection'
import type { Product } from '@/types/product'

function makeProduct(overrides: Partial<Product> & { id: number }): Product {
  return {
    potterId: 1,
    title: { en: `Piece ${overrides.id}`, ja: `作品${overrides.id}`, zh: '' },
    description: {
      en: 'Handcrafted stoneware',
      ja: '益子焼の手仕事',
      zh: '',
    },
    price: 5000,
    stock: 2,
    photos: ['/p1.jpg'],
    mainImage: '/main.jpg',
    tags: [],
    category: 'vase',
    isDraft: false,
    createdAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  }
}

function makePotter(
  overrides: Partial<FeaturedPotterCandidate> & { id: number }
): FeaturedPotterCandidate {
  return {
    name: { en: `Potter ${overrides.id}`, ja: `作家${overrides.id}`, zh: '' },
    bio: { en: 'Bio', ja: '紹介', zh: '' },
    style: { en: 'Shino', ja: '志野', zh: '' },
    imageUrl: '/potter.jpg',
    photos: [],
    active: true,
    isDraft: false,
    inStockCount: 3,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  }
}

describe('featuredSelection', () => {
  it('excludes sold-out, draft, and imageless products and diversifies by potter & category', () => {
    const candidates: Product[] = [
      makeProduct({ id: 1, stock: 0, potterId: 10, category: 'vase' }),
      makeProduct({ id: 2, isDraft: true, potterId: 11, category: 'cup' }),
      makeProduct({ id: 3, mainImage: '', potterId: 12, category: 'plate' }),
      makeProduct({
        id: 4,
        potterId: 1,
        category: 'vase',
        createdAt: '2026-05-01T00:00:00.000Z',
      }),
      makeProduct({
        id: 5,
        potterId: 1,
        category: 'cup',
        createdAt: '2026-04-01T00:00:00.000Z',
      }),
      makeProduct({
        id: 6,
        potterId: 2,
        category: 'vase',
        createdAt: '2026-03-01T00:00:00.000Z',
      }),
      makeProduct({
        id: 7,
        potterId: 2,
        category: 'cup',
        createdAt: '2026-02-01T00:00:00.000Z',
      }),
      makeProduct({
        id: 8,
        potterId: 3,
        category: 'plate',
        createdAt: '2026-01-01T00:00:00.000Z',
      }),
    ]

    const result = selectFeaturedProducts(candidates, 3)
    expect(result.map((p) => p.id)).toEqual([4, 7, 8])
  })

  it('falls back gracefully when fewer than 3 categories or potters exist', () => {
    const candidates: Product[] = [
      makeProduct({ id: 1, potterId: 1, category: 'vase' }),
      makeProduct({ id: 2, potterId: 1, category: 'vase' }),
      makeProduct({ id: 3, potterId: 2, category: 'vase' }),
    ]

    const result = selectFeaturedProducts(candidates, 3)
    expect(result).toHaveLength(3)
    expect(new Set(result.map((p) => p.potterId)).size).toBe(2)
  })

  it('selects active potters with in-stock products and diversifies by style', () => {
    const candidates: FeaturedPotterCandidate[] = [
      makePotter({ id: 1, active: false, inStockCount: 10 }),
      makePotter({ id: 2, inStockCount: 0 }),
      makePotter({
        id: 3,
        style: { en: 'Oribe', ja: '', zh: '' },
        inStockCount: 5,
      }),
      makePotter({
        id: 4,
        style: { en: 'Oribe', ja: '', zh: '' },
        inStockCount: 4,
      }),
      makePotter({
        id: 5,
        style: { en: 'Shino', ja: '', zh: '' },
        inStockCount: 3,
      }),
      makePotter({
        id: 6,
        style: { en: 'Kohiki', ja: '', zh: '' },
        inStockCount: 2,
      }),
    ]

    const result = selectFeaturedPotters(candidates, 3)
    expect(result.map((p) => p.id)).toEqual([3, 5, 6])
  })
})
