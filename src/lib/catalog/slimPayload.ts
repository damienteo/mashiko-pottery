import type { FairStallItem } from '@/types/fairMap'
import type { Locale } from '@/types/i18n'
import type { Potter } from '@/types/potter'
import type { Product } from '@/types/product'

type LocalizedText = Record<Locale, string>

const MEDIA_BASE_PATTERNS = [
  /^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(.+)$/,
  /^(https:\/\/[^/]*damienteo\.com\/)(.+)$/,
  /^(https:\/\/[^/]+\.r2\.dev\/)(.+)$/,
]

/**
 * Strips unused locale strings from a LocalizedText object before serializing
 * across the Server → Client Component boundary, shrinking HTML/RSC payloads
 * (and therefore ISR write units and Fast Origin Transfer).
 */
export function pickLocaleText(
  value: LocalizedText | undefined,
  locale: Locale,
  options?: { keepEn?: boolean }
): LocalizedText {
  const active = value?.[locale] || value?.en || ''
  const result: LocalizedText = { en: '', ja: '', zh: '' }
  result[locale] = active
  if (options?.keepEn && value?.en) {
    result.en = value.en
  }
  return result
}

export function slimPotterForLocale<T extends Potter>(
  potter: T,
  locale: Locale
): T {
  const nestedProducts = (potter as Potter & { products?: Product[] }).products
  return {
    ...potter,
    name: pickLocaleText(potter.name, locale),
    bio: pickLocaleText(potter.bio, locale),
    ...(potter.style
      ? { style: pickLocaleText(potter.style, locale, { keepEn: true }) }
      : {}),
    ...(Array.isArray(nestedProducts)
      ? {
          products: nestedProducts.map((p) => slimProductForLocale(p, locale)),
        }
      : {}),
  }
}

export function slimProductForLocale<T extends Product>(
  product: T,
  locale: Locale
): T {
  const nestedPotter = (product as Product & { potter?: Potter }).potter
  return {
    ...product,
    title: pickLocaleText(product.title, locale),
    description: pickLocaleText(product.description, locale),
    ...(nestedPotter
      ? { potter: slimPotterForLocale(nestedPotter, locale) }
      : {}),
  }
}

function detectCloudinaryBase(stalls: readonly FairStallItem[]): string {
  for (const stall of stalls) {
    const candidates = [
      stall.potter.imageUrl,
      ...stall.potter.thumbPhotos,
      ...Object.values(stall.potter.categoryThumbs).flat(),
    ]
    for (const url of candidates) {
      if (!url) continue
      for (const pattern of MEDIA_BASE_PATTERNS) {
        const match = pattern.exec(url)
        if (match) return match[1]
      }
    }
  }
  return ''
}

function stripBase(url: string, base: string): string {
  return base && url.startsWith(base) ? url.slice(base.length) : url
}

function restoreBase(url: string, base: string): string {
  if (
    !base ||
    !url ||
    url.startsWith('http://') ||
    url.startsWith('https://') ||
    url.startsWith('/')
  ) {
    return url
  }
  return `${base}${url}`
}

/**
 * Compacts FairStallItem[] for SSR/ISR serialization by:
 * 1. Extracting the repeated Cloudinary `https://res.cloudinary.com/<cloud>/image/upload/`
 *    prefix once into `cloudinaryBase`.
 * 2. Stripping unused locales from zoneName, potter.name, and potter.style (keeping
 *    `style.en` as the canonical filter key).
 */
export function compactFairStalls(
  stalls: readonly FairStallItem[],
  locale: Locale
): { cloudinaryBase: string; stalls: FairStallItem[] } {
  const cloudinaryBase = detectCloudinaryBase(stalls)

  const compacted = stalls.map((stall) => {
    const categoryThumbs: Record<string, string[]> = {}
    for (const [cat, urls] of Object.entries(stall.potter.categoryThumbs)) {
      categoryThumbs[cat] = urls.map((u) => stripBase(u, cloudinaryBase))
    }

    return {
      ...stall,
      zoneName: pickLocaleText(stall.zoneName, locale),
      potter: {
        ...stall.potter,
        name: pickLocaleText(stall.potter.name, locale),
        ...(stall.potter.style
          ? {
              style: pickLocaleText(stall.potter.style, locale, {
                keepEn: true,
              }),
            }
          : {}),
        ...(stall.potter.imageUrl
          ? { imageUrl: stripBase(stall.potter.imageUrl, cloudinaryBase) }
          : {}),
        thumbPhotos: stall.potter.thumbPhotos.map((u) =>
          stripBase(u, cloudinaryBase)
        ),
        categoryThumbs,
      },
    }
  })

  return { cloudinaryBase, stalls: compacted }
}

/**
 * Restores full Cloudinary URLs on the client from compacted FairStallItem[].
 */
export function expandFairStalls(
  stalls: readonly FairStallItem[],
  cloudinaryBase?: string
): FairStallItem[] {
  if (!cloudinaryBase) return stalls as FairStallItem[]

  return stalls.map((stall) => {
    const categoryThumbs: Record<string, string[]> = {}
    for (const [cat, urls] of Object.entries(stall.potter.categoryThumbs)) {
      categoryThumbs[cat] = urls.map((u) => restoreBase(u, cloudinaryBase))
    }

    return {
      ...stall,
      potter: {
        ...stall.potter,
        ...(stall.potter.imageUrl
          ? { imageUrl: restoreBase(stall.potter.imageUrl, cloudinaryBase) }
          : {}),
        thumbPhotos: stall.potter.thumbPhotos.map((u) =>
          restoreBase(u, cloudinaryBase)
        ),
        categoryThumbs,
      },
    }
  })
}
