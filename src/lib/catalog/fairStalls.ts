import { unstable_cache } from 'next/cache'
import { prisma } from '@/lib/prisma'
import { asLocalized } from './serialize'
import { FAIR_ZONE_MAP, isFairZoneKey } from '@/constants/fairZones'
import type { FairStallItem } from '@/types/fairMap'

export async function listFairStalls(): Promise<FairStallItem[]> {
  const rows = await prisma.fairStall.findMany({
    where: {
      isSample: true,
      potter: {
        active: true,
        isDraft: false,
      },
    },
    orderBy: [{ sampleBoothCode: 'asc' }],
    select: {
      id: true,
      potterId: true,
      zoneKey: true,
      zoneNameJa: true,
      zoneNameEn: true,
      zoneNameZh: true,
      sampleBoothCode: true,
      lat: true,
      lng: true,
      fairSeasonLabel: true,
      isSample: true,
      potter: {
        select: {
          id: true,
          name: true,
          style: true,
          imageUrl: true,
          products: {
            where: { isDraft: false },
            select: {
              category: true,
              stock: true,
              mainImage: true,
            },
            orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
          },
        },
      },
    },
  })

  return rows
    .filter((row) => isFairZoneKey(row.zoneKey))
    .map((row) => {
      const zoneKey = row.zoneKey as FairStallItem['zoneKey']
      const fallbackZone = FAIR_ZONE_MAP[zoneKey]
      const products = row.potter.products

      const categorySet = new Set<string>()
      const thumbPhotos: string[] = []
      const seenThumbs = new Set<string>()
      const seenThumbCategories = new Set<string>()
      const fallbackThumbs: string[] = []
      const categoryThumbs: Record<string, string[]> = {}
      let inStockCount = 0

      for (const product of products) {
        if (product.category) {
          categorySet.add(product.category)
        }
        if (typeof product.stock === 'number' && product.stock > 0) {
          inStockCount += 1
        }
        if (product.mainImage) {
          if (product.category) {
            const list =
              categoryThumbs[product.category] ??
              (categoryThumbs[product.category] = [])
            if (list.length < 3 && !list.includes(product.mainImage)) {
              list.push(product.mainImage)
            }
          }
          if (!seenThumbs.has(product.mainImage)) {
            seenThumbs.add(product.mainImage)
            // First pass: pick 1 representative piece per distinct pottery form
            if (
              thumbPhotos.length < 6 &&
              product.category &&
              !seenThumbCategories.has(product.category)
            ) {
              seenThumbCategories.add(product.category)
              thumbPhotos.push(product.mainImage)
            } else if (fallbackThumbs.length < 6) {
              fallbackThumbs.push(product.mainImage)
            }
          }
        }
      }

      for (const extra of fallbackThumbs) {
        if (thumbPhotos.length >= 6) break
        thumbPhotos.push(extra)
      }

      return {
        id: row.id,
        potterId: row.potterId,
        zoneKey,
        zoneName: {
          ja: row.zoneNameJa || fallbackZone.name.ja,
          en: row.zoneNameEn || fallbackZone.name.en,
          zh: row.zoneNameZh || fallbackZone.name.zh,
        },
        sampleBoothCode: row.sampleBoothCode,
        lat: row.lat,
        lng: row.lng,
        fairSeasonLabel: row.fairSeasonLabel,
        isSample: row.isSample,
        potter: {
          id: row.potter.id,
          name: asLocalized(row.potter.name),
          style:
            row.potter.style == null
              ? undefined
              : asLocalized(row.potter.style),
          imageUrl: row.potter.imageUrl ?? undefined,
          thumbPhotos,
          categoryThumbs,
          categories: Array.from(categorySet).sort(),
          inStockCount,
          totalProducts: products.length,
        },
      }
    })
}

export const getCachedFairStalls = unstable_cache(
  async () => listFairStalls(),
  ['public-fair-stalls-v11'],
  { revalidate: 604800, tags: ['catalog', 'catalog-potters', 'fair-map'] }
)
