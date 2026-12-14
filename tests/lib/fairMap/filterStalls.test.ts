import {
  extractCategoryOptions,
  extractStyleOptions,
  filterFairStalls,
  getStallPreviewThumbs,
  shortStyleLabel,
} from '@/lib/fairMap/filterStalls'
import type { FairStallItem } from '@/types/fairMap'

const sampleStalls: FairStallItem[] = [
  {
    id: 'stall-1',
    potterId: 3,
    zoneKey: 'jonaizaka',
    zoneName: {
      ja: '城内坂通り',
      en: 'Jonai-zaka Main Street',
      zh: '城内坂主街',
    },
    sampleBoothCode: 'DEMO-A01',
    lat: 36.4655,
    lng: 140.0975,
    fairSeasonLabel: 'Spring / Autumn Sample Layout',
    isSample: true,
    potter: {
      id: 3,
      name: { ja: '水瀬 葵', en: 'Aoi Minase', zh: '水濑 葵' },
      style: {
        ja: '練り込み',
        en: 'Nerikomi (coloured clay inlay)',
        zh: '绞胎（练纹）',
      },
      imageUrl: 'https://res.cloudinary.com/demo/image/upload/v1/a.jpg',
      thumbPhotos: ['https://res.cloudinary.com/demo/image/upload/v1/a.jpg'],
      categoryThumbs: {
        cup: ['https://res.cloudinary.com/demo/image/upload/v1/cup-1.jpg'],
        vase: ['https://res.cloudinary.com/demo/image/upload/v1/vase-1.jpg'],
      },
      categories: ['cup', 'vase'],
      inStockCount: 12,
      totalProducts: 15,
    },
  },
  {
    id: 'stall-2',
    potterId: 5,
    zoneKey: 'kyohan',
    zoneName: {
      ja: '共販センター周辺',
      en: 'Kyohan Center Area',
      zh: '共贩中心周边',
    },
    sampleBoothCode: 'DEMO-B01',
    lat: 36.4652,
    lng: 140.1022,
    fairSeasonLabel: 'Spring / Autumn Sample Layout',
    isSample: true,
    potter: {
      id: 5,
      name: { ja: '茜 文子', en: 'Fumiko Akane', zh: '茜 文子' },
      style: {
        ja: '柿釉',
        en: 'Kaki (persimmon glaze)',
        zh: '柿釉',
      },
      imageUrl: 'https://res.cloudinary.com/demo/image/upload/v1/b.jpg',
      thumbPhotos: ['https://res.cloudinary.com/demo/image/upload/v1/b.jpg'],
      categoryThumbs: {
        bowl: ['https://res.cloudinary.com/demo/image/upload/v1/bowl-1.jpg'],
      },
      categories: ['bowl', 'plate'],
      inStockCount: 8,
      totalProducts: 10,
    },
  },
]

describe('fairMap filterStalls helpers', () => {
  it('shortens parenthetical glaze descriptions cleanly', () => {
    expect(shortStyleLabel('Nerikomi (coloured clay inlay)')).toBe('Nerikomi')
    expect(shortStyleLabel('柿釉（かきゆう）')).toBe('柿釉')
    expect(shortStyleLabel('青磁')).toBe('青磁')
  })

  it('extracts sorted unique style options for the active locale', () => {
    const enOpts = extractStyleOptions(sampleStalls, 'en')
    expect(enOpts).toEqual([
      { value: 'Kaki (persimmon glaze)', label: 'Kaki' },
      { value: 'Nerikomi (coloured clay inlay)', label: 'Nerikomi' },
    ])

    const jaOpts = extractStyleOptions(sampleStalls, 'ja')
    expect(jaOpts.map((o) => o.label)).toContain('柿釉')
    expect(jaOpts.map((o) => o.label)).toContain('練り込み')
  })

  it('extracts category options preserving canonical order', () => {
    const cats = extractCategoryOptions(sampleStalls, [
      'vase',
      'cup',
      'plate',
      'bowl',
    ])
    expect(cats).toEqual(['vase', 'cup', 'plate', 'bowl'])
  })

  it('filters stalls by zone, style, and pottery form', () => {
    expect(
      filterFairStalls(sampleStalls, { zone: 'all', style: '', category: '' })
    ).toHaveLength(2)

    expect(
      filterFairStalls(sampleStalls, {
        zone: 'jonaizaka',
        style: '',
        category: '',
      }).map((s) => s.sampleBoothCode)
    ).toEqual(['DEMO-A01'])

    expect(
      filterFairStalls(sampleStalls, {
        zone: 'all',
        style: 'Kaki (persimmon glaze)',
        category: '',
      }).map((s) => s.sampleBoothCode)
    ).toEqual(['DEMO-B01'])

    expect(
      filterFairStalls(sampleStalls, {
        zone: 'all',
        style: '',
        category: 'bowl',
      }).map((s) => s.sampleBoothCode)
    ).toEqual(['DEMO-B01'])

    expect(
      filterFairStalls(sampleStalls, {
        zone: 'jonaizaka',
        style: '',
        category: 'bowl',
      })
    ).toHaveLength(0)
  })

  it('swaps preview thumbnails to match the active pottery form filter', () => {
    expect(getStallPreviewThumbs(sampleStalls[0].potter, '', 3)).toEqual([
      'https://res.cloudinary.com/demo/image/upload/v1/a.jpg',
    ])
    expect(getStallPreviewThumbs(sampleStalls[0].potter, 'vase', 3)).toEqual([
      'https://res.cloudinary.com/demo/image/upload/v1/vase-1.jpg',
    ])
    expect(getStallPreviewThumbs(sampleStalls[0].potter, 'teapot', 3)).toEqual([
      'https://res.cloudinary.com/demo/image/upload/v1/a.jpg',
    ])
  })
})
