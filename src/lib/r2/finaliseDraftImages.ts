import { moveR2ImagePair } from '@/lib/r2/client'
import { isR2MediaUrl } from '@/lib/r2/urls'

function areStringArraysEqual(
  a: string[] | undefined,
  b: string[] | null | undefined
): boolean {
  if (!a || !b) return a === b
  if (a.length !== b.length) return false
  return a.every((val, idx) => val === b[idx])
}

function extractR2DraftBaseKey(
  url: string,
  folderType: 'products' | 'potters'
): string | null {
  if (!isR2MediaUrl(url)) return null
  try {
    const { pathname } = new URL(url)
    const key = pathname.replace(/^\/+/, '').replace(/\.webp$/i, '')
    if (!key.startsWith(`drafts/${folderType}/`)) return null
    return key
  } catch {
    return null
  }
}

/**
 * Moves images from a draft R2 prefix (`drafts/<folderType>/...`) to a
 * finalized prefix (`<folderType>/<finalId>/...`).
 */
export async function finaliseDraftImages({
  imageUrl,
  photos,
  folderType,
  finalId,
}: {
  imageUrl?: string
  photos?: string[]
  folderType: 'products' | 'potters'
  finalId: string
}): Promise<{
  imageUrl?: string
  photos?: string[]
}> {
  const updated: {
    imageUrl?: string
    photos?: string[]
  } = {}

  const renameAsset = async (url: string): Promise<string> => {
    try {
      const draftBaseKey = extractR2DraftBaseKey(url, folderType)
      if (!draftBaseKey) return url

      const fileName = draftBaseKey.split('/').pop()
      if (!fileName) return url

      const newBaseKey = `${folderType}/${finalId}/${fileName}`
      return await moveR2ImagePair(draftBaseKey, newBaseKey)
    } catch (err) {
      console.error('R2 draft image move failed:', err)
      return url
    }
  }

  if (imageUrl) {
    updated.imageUrl = await renameAsset(imageUrl)
  }

  if (photos?.length) {
    updated.photos = await Promise.all(photos.map(renameAsset))
  }

  return updated
}

/**
 * Promote draft R2 images and return only fields whose URLs changed.
 */
export async function getFinalisedImagePatch<
  TField extends 'mainImage' | 'imageUrl',
>({
  imageUrl,
  imageField,
  photos,
  folderType,
  finalId,
}: {
  imageUrl?: string | null
  imageField: TField
  photos?: string[] | null
  folderType: 'products' | 'potters'
  finalId: string | number
}): Promise<Partial<Record<TField, string>> & { photos?: string[] }> {
  const finalized = await finaliseDraftImages({
    imageUrl: imageUrl ?? undefined,
    photos: photos ?? undefined,
    folderType,
    finalId: String(finalId),
  })

  const imageChanged = Boolean(
    finalized.imageUrl && finalized.imageUrl !== imageUrl
  )
  const photosChanged = Boolean(
    finalized.photos && !areStringArraysEqual(finalized.photos, photos)
  )

  return {
    ...(imageChanged && finalized.imageUrl
      ? { [imageField]: finalized.imageUrl }
      : {}),
    ...(photosChanged && finalized.photos ? { photos: finalized.photos } : {}),
  } as Partial<Record<TField, string>> & { photos?: string[] }
}
