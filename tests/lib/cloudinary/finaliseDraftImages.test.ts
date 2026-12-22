const mockMovePair = jest.fn()

jest.mock('@/lib/r2/client', () => ({
  moveR2ImagePair: (...args: unknown[]) => mockMovePair(...args),
}))

import { getFinalisedImagePatch } from '@/lib/cloudinary/finaliseDraftImages'

const BASE = 'https://pottery-media.damienteo.com'

describe('getFinalisedImagePatch', () => {
  beforeEach(() => {
    mockMovePair.mockReset()
  })

  it('returns only image and photo fields whose URLs changed after promoting R2 drafts', async () => {
    mockMovePair.mockResolvedValueOnce(`${BASE}/products/5/hero.webp`)
    mockMovePair.mockResolvedValueOnce(`${BASE}/products/5/gal1.webp`)

    const patch = await getFinalisedImagePatch({
      imageUrl: `${BASE}/drafts/products/hero.webp`,
      imageField: 'mainImage',
      photos: [`${BASE}/drafts/products/gal1.webp`],
      folderType: 'products',
      finalId: 5,
    })

    expect(mockMovePair).toHaveBeenCalledWith(
      'drafts/products/hero',
      'products/5/hero'
    )
    expect(mockMovePair).toHaveBeenCalledWith(
      'drafts/products/gal1',
      'products/5/gal1'
    )
    expect(patch).toEqual({
      mainImage: `${BASE}/products/5/hero.webp`,
      photos: [`${BASE}/products/5/gal1.webp`],
    })
  })

  it('returns an empty patch when URLs are already finalized', async () => {
    const patch = await getFinalisedImagePatch({
      imageUrl: `${BASE}/potters/2/a.webp`,
      imageField: 'imageUrl',
      photos: [`${BASE}/potters/2/b.webp`],
      folderType: 'potters',
      finalId: 2,
    })

    expect(patch).toEqual({})
    expect(mockMovePair).not.toHaveBeenCalled()
  })
})
