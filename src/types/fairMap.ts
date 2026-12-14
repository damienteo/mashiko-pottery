import type { Locale, LocalizedString } from '@/types/i18n'

export const FAIR_ZONE_KEYS = [
  'jonaizaka',
  'kyohan',
  'iseki',
  'kenmoku',
  'satoyama',
] as const

export type FairZoneKey = (typeof FAIR_ZONE_KEYS)[number]

export interface FairZoneMeta {
  key: FairZoneKey
  prefix: string
  /** Approximate map center for Leaflet flyTo only — never displayed in UI */
  center: [number, number]
  zoom: number
  /** Zone accent color (hex) for map pins, chips, and badges */
  color: string
  /** Soft fill color for subtle zone halo on map */
  haloColor: string
  name: Record<Locale, string>
  tagline: Record<Locale, string>
}

export interface FairStallItem {
  id: string
  potterId: number
  zoneKey: FairZoneKey
  zoneName: Record<Locale, string>
  sampleBoothCode: string
  /** Approximate map placement for Leaflet rendering only — never displayed in UI */
  lat: number
  /** Approximate map placement for Leaflet rendering only — never displayed in UI */
  lng: number
  fairSeasonLabel: string
  isSample: boolean
  potter: {
    id: number
    name: LocalizedString
    style?: LocalizedString
    imageUrl?: string
    /** Up to 6 representative product image URLs for hover peeks & zoomed-in pins */
    thumbPhotos: string[]
    /** Representative product image URLs grouped by pottery form (category) */
    categoryThumbs: Record<string, string[]>
    categories: string[]
    inStockCount: number
    totalProducts: number
  }
}
