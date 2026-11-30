const mockRename = jest.fn()

jest.mock('cloudinary', () => ({
  v2: {
    uploader: {
      rename: (...args: unknown[]) => mockRename(...args),
    },
  },
}))

import { getFinalisedImagePatch } from '@/lib/cloudinary/finaliseDraftImages'

describe('getFinalisedImagePatch', () => {
  beforeEach(() => {
    mockRename.mockReset()
  })

  it('returns only image and photo fields whose URLs changed after promoting drafts', async () => {
    mockRename.mockResolvedValueOnce({
      secure_url:
        'https://res.cloudinary.com/demo/image/upload/products/5/hero.jpg',
    })
    mockRename.mockResolvedValueOnce({
      secure_url:
        'https://res.cloudinary.com/demo/image/upload/products/5/gal1.jpg',
    })

    const patch = await getFinalisedImagePatch({
      imageUrl:
        'https://res.cloudinary.com/demo/image/upload/drafts/products/hero.jpg',
      imageField: 'mainImage',
      photos: [
        'https://res.cloudinary.com/demo/image/upload/drafts/products/gal1.jpg',
      ],
      folderType: 'products',
      finalId: 5,
    })

    expect(patch).toEqual({
      mainImage:
        'https://res.cloudinary.com/demo/image/upload/products/5/hero.jpg',
      photos: [
        'https://res.cloudinary.com/demo/image/upload/products/5/gal1.jpg',
      ],
    })
  })

  it('returns an empty patch when URLs are already finalized', async () => {
    const patch = await getFinalisedImagePatch({
      imageUrl: 'https://res.cloudinary.com/demo/image/upload/potters/2/a.jpg',
      imageField: 'imageUrl',
      photos: ['https://res.cloudinary.com/demo/image/upload/potters/2/b.jpg'],
      folderType: 'potters',
      finalId: 2,
    })

    expect(patch).toEqual({})
    expect(mockRename).not.toHaveBeenCalled()
  })
})
