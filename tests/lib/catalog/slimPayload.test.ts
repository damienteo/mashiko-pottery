import {
  compactFairStalls,
  expandFairStalls,
  pickLocaleText,
  slimPotterForLocale,
  slimProductForLocale,
} from '@/lib/catalog/slimPayload'
import type { FairStallItem } from '@/types/fairMap'
import type { Potter } from '@/types/potter'
import type { Product } from '@/types/product'

const CLOUD = 'https://res.cloudinary.com/demo/image/upload/'

describe('slimPayload helpers', () => {
  it('strips unused locales while optionally preserving en as canonical key', () => {
    const text = { en: 'Kaki-yu', ja: '柿釉', zh: '柿釉' }
    expect(pickLocaleText(text, 'ja')).toEqual({ en: '', ja: '柿釉', zh: '' })
    expect(pickLocaleText(text, 'ja', { keepEn: true })).toEqual({
      en: 'Kaki-yu',
      ja: '柿釉',
      zh: '',
    })
  })

  it('slims product and nested potter text to the active locale', () => {
    const product = {
      id: 1,
      title: { en: 'Tea Bowl', ja: '茶碗', zh: '茶碗' },
      description: { en: 'EN desc', ja: 'JA desc', zh: 'ZH desc' },
      price: 5000,
      stock: 1,
      potterId: 2,
      photos: [],
      tags: [],
      isDraft: false,
      potter: {
        id: 2,
        name: { en: 'Kenji', ja: '健二', zh: '健二' },
        bio: { en: 'EN bio', ja: 'JA bio', zh: 'ZH bio' },
        style: { en: 'Kaki-yu', ja: '柿釉', zh: '柿釉' },
      } as Potter,
    } as Product & { potter: Potter }

    const slim = slimProductForLocale(product, 'ja')
    expect(slim.title).toEqual({ en: '', ja: '茶碗', zh: '' })
    expect(slim.description).toEqual({ en: '', ja: 'JA desc', zh: '' })
    expect(slim.potter.name).toEqual({ en: '', ja: '健二', zh: '' })
    expect(slim.potter.style).toEqual({ en: 'Kaki-yu', ja: '柿釉', zh: '' })
  })

  it('slims potter text to the active locale', () => {
    const potter = {
      id: 2,
      name: { en: 'Kenji', ja: '健二', zh: '健二' },
      bio: { en: 'EN bio', ja: 'JA bio', zh: 'ZH bio' },
      style: { en: 'Nuka-yu', ja: '糠白釉', zh: '糠白釉' },
    } as Potter

    const slim = slimPotterForLocale(potter, 'zh')
    expect(slim.name).toEqual({ en: '', ja: '', zh: '健二' })
    expect(slim.bio).toEqual({ en: '', ja: '', zh: 'ZH bio' })
    expect(slim.style).toEqual({ en: 'Nuka-yu', ja: '', zh: '糠白釉' })
  })

  it('compacts and round-trips Cloudinary URLs in fair stalls', () => {
    const stalls: FairStallItem[] = [
      {
        id: 'stall-1',
        potterId: 1,
        zoneKey: 'jonaizaka',
        zoneName: { en: 'Jonai-zaka', ja: '城内坂通り', zh: '城内坂主街' },
        sampleBoothCode: 'DEMO-A01',
        lat: 36.4655,
        lng: 140.0975,
        fairSeasonLabel: 'Spring',
        isSample: true,
        potter: {
          id: 1,
          name: { en: 'Kenji', ja: '健二', zh: '健二' },
          style: { en: 'Kaki-yu', ja: '柿釉', zh: '柿釉' },
          imageUrl: `${CLOUD}v1/potter.jpg`,
          thumbPhotos: [`${CLOUD}v1/a.jpg`, '/images/local.webp'],
          categoryThumbs: {
            bowl: [`${CLOUD}v1/a.jpg`, `${CLOUD}v1/b.jpg`],
          },
          categories: ['bowl'],
          inStockCount: 2,
          totalProducts: 2,
        },
      },
    ]

    const { cloudinaryBase, stalls: compacted } = compactFairStalls(
      stalls,
      'ja'
    )
    expect(cloudinaryBase).toBe(CLOUD)
    expect(compacted[0].potter.imageUrl).toBe('v1/potter.jpg')
    expect(compacted[0].potter.thumbPhotos).toEqual([
      'v1/a.jpg',
      '/images/local.webp',
    ])
    expect(compacted[0].potter.categoryThumbs.bowl).toEqual([
      'v1/a.jpg',
      'v1/b.jpg',
    ])
    expect(compacted[0].zoneName).toEqual({ en: '', ja: '城内坂通り', zh: '' })
    expect(compacted[0].potter.style).toEqual({
      en: 'Kaki-yu',
      ja: '柿釉',
      zh: '',
    })

    const expanded = expandFairStalls(compacted, cloudinaryBase)
    expect(expanded[0].potter.imageUrl).toBe(`${CLOUD}v1/potter.jpg`)
    expect(expanded[0].potter.thumbPhotos).toEqual([
      `${CLOUD}v1/a.jpg`,
      '/images/local.webp',
    ])
    expect(expanded[0].potter.categoryThumbs.bowl).toEqual([
      `${CLOUD}v1/a.jpg`,
      `${CLOUD}v1/b.jpg`,
    ])
  })
})
