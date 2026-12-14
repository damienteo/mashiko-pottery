import { isFairZoneKey } from '@/constants/fairZones'
import type { FairZoneKey } from '@/types/fairMap'

const STORAGE_KEY = 'mashiko-fair-map-state-v1'

export interface FairMapCameraState {
  center: [number, number]
  zoom: number
}

export interface FairMapSessionState {
  viewMode?: 'map' | 'list'
  activeZone?: FairZoneKey | 'all'
  selectedStyle?: string
  selectedCategory?: string
  selectedStallId?: string | null
  camera?: FairMapCameraState | null
}

function isValidCamera(value: unknown): value is FairMapCameraState {
  if (!value || typeof value !== 'object') return false
  const rec = value as Record<string, unknown>
  if (!Array.isArray(rec.center) || rec.center.length !== 2) return false
  const [lat, lng] = rec.center
  return (
    typeof lat === 'number' &&
    Number.isFinite(lat) &&
    typeof lng === 'number' &&
    Number.isFinite(lng) &&
    typeof rec.zoom === 'number' &&
    Number.isFinite(rec.zoom) &&
    rec.zoom >= 13 &&
    rec.zoom <= 19
  )
}

export function readFairMapState(): FairMapSessionState {
  if (typeof window === 'undefined') return {}
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw) as Record<string, unknown>
    const result: FairMapSessionState = {}

    if (parsed.viewMode === 'map' || parsed.viewMode === 'list') {
      result.viewMode = parsed.viewMode
    }
    if (
      parsed.activeZone === 'all' ||
      (typeof parsed.activeZone === 'string' &&
        isFairZoneKey(parsed.activeZone))
    ) {
      result.activeZone = parsed.activeZone
    }
    if (typeof parsed.selectedStyle === 'string') {
      result.selectedStyle = parsed.selectedStyle
    }
    if (typeof parsed.selectedCategory === 'string') {
      result.selectedCategory = parsed.selectedCategory
    }
    if (
      typeof parsed.selectedStallId === 'string' ||
      parsed.selectedStallId === null
    ) {
      result.selectedStallId = parsed.selectedStallId
    }
    if (isValidCamera(parsed.camera)) {
      result.camera = parsed.camera
    }

    return result
  } catch {
    return {}
  }
}

export function writeFairMapState(patch: Partial<FairMapSessionState>): void {
  if (typeof window === 'undefined') return
  try {
    const current = readFairMapState()
    const next: FairMapSessionState = { ...current, ...patch }
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  } catch {
    // Ignore storage errors in private/restricted browsing modes
  }
}
