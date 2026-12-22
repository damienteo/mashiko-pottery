'use client'

import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { useTranslations } from 'next-intl'
import {
  FAIR_PUBLIC_LANDMARKS,
  FAIR_ZONES,
  FAIR_ZONE_MAP,
  MASHIKO_FAIR_CENTER,
  MASHIKO_FAIR_DEFAULT_ZOOM,
} from '@/constants/fairZones'
import { localizedText } from '@/lib/catalog/serialize'
import { isR2MediaUrl, toR2ThumbUrl } from '@/lib/r2/urls'
import {
  getStallPreviewThumbs,
  shortStyleLabel,
} from '@/lib/fairMap/filterStalls'
import {
  readFairMapState,
  writeFairMapState,
} from '@/lib/fairMap/mapSessionState'
import type { FairStallItem, FairZoneKey } from '@/types/fairMap'
import type { Locale } from '@/types/i18n'

interface LeafletFairMapProps {
  stalls: readonly FairStallItem[]
  selectedStallId: string | null
  hoveredStallId?: string | null
  activeZone: FairZoneKey | 'all'
  activeCategory?: string
  locale: Locale
  onSelectStall: (stall: FairStallItem) => void
  onSelectZone: (zone: FairZoneKey | 'all') => void
}

interface HoverPeekState {
  stall: FairStallItem
  x: number
  y: number
}

const OSM_TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
const TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'

const THUMB_PIN_MIN_ZOOM = 17
const TABLE_PIN_MIN_ZOOM = 18
const SHOWCASE_PIN_MIN_ZOOM = 19
const HOVER_PEEK_DELAY_MS = 140
const PEEK_CARD_WIDTH_SM = 248
const PEEK_CARD_WIDTH_LG = 304

type PinVisualMode = 'pill' | 'thumb' | 'table' | 'showcase'

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

/**
 * Generates a lightweight thumbnail URL for map pins & hover peeks.
 * Uses pre-generated R2 `__thumb.webp` siblings (zero on-the-fly transforms),
 * with legacy Cloudinary fallback.
 */
function toThumbUrl(url: string, size = 160): string {
  if (isR2MediaUrl(url)) {
    return toR2ThumbUrl(url)
  }
  if (!url.includes('res.cloudinary.com') || !url.includes('/upload/')) {
    return url
  }
  return url.replace(
    '/upload/',
    `/upload/f_auto,q_auto:eco,w_${size},h_${size},c_fill,g_auto/`
  )
}

function createPinIcon(
  stall: FairStallItem,
  zoneColor: string,
  zoneName: string,
  potterName: string,
  isSelected: boolean,
  pinMode: PinVisualMode,
  activeCategory: string
): L.DivIcon {
  const safeName = escapeHtml(potterName || stall.sampleBoothCode)
  const safeLabel = escapeHtml(`${zoneName} · ${potterName}`)

  if (pinMode === 'table' || pinMode === 'showcase') {
    const thumbLimit = pinMode === 'showcase' ? 6 : 3
    const tableThumbs = getStallPreviewThumbs(
      stall.potter,
      activeCategory,
      thumbLimit
    )
    const thumbsHtml =
      tableThumbs.length > 0
        ? `<div class="fair-pin-table__photos">${tableThumbs
            .map(
              (src) =>
                `<img class="fair-pin-table__img" src="${escapeHtml(toThumbUrl(src, 96))}" alt="" loading="lazy" decoding="async" />`
            )
            .join('')}</div>`
        : ''

    const html = `
      <div
        class="fair-pin fair-pin--centered fair-pin--table ${isSelected ? 'fair-pin--active' : ''}"
        role="button"
        tabindex="0"
        aria-label="${safeLabel}"
        style="--pin-color: ${zoneColor};"
      >
        ${thumbsHtml}
        <div class="fair-pin-table__label">
          <span class="fair-pin__dot"></span>
          <span class="fair-pin__code">${safeName}</span>
        </div>
      </div>
    `

    return L.divIcon({
      html,
      className: 'fair-pin-wrapper',
      iconSize: [0, 0],
      iconAnchor: [0, 0],
    })
  }

  const matchedThumb =
    pinMode === 'thumb'
      ? getStallPreviewThumbs(stall.potter, activeCategory, 1)[0] ||
        stall.potter.imageUrl
      : undefined

  const leadingHtml = matchedThumb
    ? `<img class="fair-pin__thumb" src="${escapeHtml(toThumbUrl(matchedThumb, 64))}" alt="" loading="lazy" decoding="async" />`
    : `<span class="fair-pin__dot"></span>`

  const html = `
    <div
      class="fair-pin fair-pin--centered ${matchedThumb ? 'fair-pin--with-thumb' : ''} ${isSelected ? 'fair-pin--active' : ''}"
      role="button"
      tabindex="0"
      aria-label="${safeLabel}"
      style="--pin-color: ${zoneColor};"
    >
      ${leadingHtml}
      <span class="fair-pin__code">${safeName}</span>
    </div>
  `

  return L.divIcon({
    html,
    className: 'fair-pin-wrapper',
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  })
}

export default function LeafletFairMap({
  stalls,
  selectedStallId,
  hoveredStallId = null,
  activeZone,
  activeCategory = '',
  locale,
  onSelectStall,
  onSelectZone,
}: LeafletFairMapProps) {
  const t = useTranslations('fairMap')
  const containerRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<L.Map | null>(null)
  const tileLayerRef = useRef<L.TileLayer | null>(null)
  const markersLayerRef = useRef<L.LayerGroup | null>(null)
  const markersByIdRef = useRef<Map<string, L.Marker>>(new Map())
  const prevSelectedIdRef = useRef<string | null>(null)
  const prevHoveredIdRef = useRef<string | null>(null)
  const zonesLayerRef = useRef<L.LayerGroup | null>(null)
  const hoverTimerRef = useRef<number | null>(null)
  const skipInitialZoneFlyRef = useRef(true)
  const skipInitialStallFlyRef = useRef(true)

  const [isDark, setIsDark] = useState(false)
  const [pinMode, setPinMode] = useState<PinVisualMode>('pill')
  const [hoverPeek, setHoverPeek] = useState<HoverPeekState | null>(null)

  // Observe documentElement.classList for theme changes
  useEffect(() => {
    const checkDark = () => document.documentElement.classList.contains('dark')
    setIsDark(checkDark())

    const observer = new MutationObserver(() => {
      setIsDark(checkDark())
    })
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    })
    return () => observer.disconnect()
  }, [])

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return

    const savedCamera = readFairMapState().camera
    const defaultZoom =
      window.innerWidth < 640
        ? MASHIKO_FAIR_DEFAULT_ZOOM - 1
        : MASHIKO_FAIR_DEFAULT_ZOOM

    const map = L.map(containerRef.current, {
      center: savedCamera?.center ?? MASHIKO_FAIR_CENTER,
      zoom: savedCamera?.zoom ?? defaultZoom,
      minZoom: 13,
      maxZoom: 19,
      zoomControl: false,
      scrollWheelZoom: true,
    })

    const tileLayer = L.tileLayer(OSM_TILE_URL, {
      attribution: TILE_ATTRIBUTION,
      maxZoom: 19,
    }).addTo(map)

    const zonesLayer = L.layerGroup().addTo(map)
    const markersLayer = L.layerGroup().addTo(map)

    const syncZoomThumbs = () => {
      const z = map.getZoom()
      const isMobile = window.innerWidth < 640
      if (!isMobile && z >= SHOWCASE_PIN_MIN_ZOOM) {
        setPinMode('showcase')
      } else if (
        z >= (isMobile ? TABLE_PIN_MIN_ZOOM + 1 : TABLE_PIN_MIN_ZOOM)
      ) {
        setPinMode('table')
      } else if (z >= THUMB_PIN_MIN_ZOOM) {
        setPinMode('thumb')
      } else {
        setPinMode('pill')
      }
    }
    const clearHover = () => {
      if (hoverTimerRef.current !== null) {
        window.clearTimeout(hoverTimerRef.current)
        hoverTimerRef.current = null
      }
      setHoverPeek(null)
    }

    const persistCamera = () => {
      const c = map.getCenter()
      writeFairMapState({
        camera: {
          center: [Number(c.lat.toFixed(6)), Number(c.lng.toFixed(6))],
          zoom: map.getZoom(),
        },
      })
    }

    syncZoomThumbs()
    map.on('zoomend', syncZoomThumbs)
    map.on('zoomend', persistCamera)
    map.on('moveend', persistCamera)
    map.on('movestart', clearHover)
    map.on('zoomstart', clearHover)

    mapRef.current = map
    tileLayerRef.current = tileLayer
    zonesLayerRef.current = zonesLayer
    markersLayerRef.current = markersLayer

    return () => {
      clearHover()
      map.off('zoomend', syncZoomThumbs)
      map.off('zoomend', persistCamera)
      map.off('moveend', persistCamera)
      map.off('movestart', clearHover)
      map.off('zoomstart', clearHover)
      map.remove()
      mapRef.current = null
      tileLayerRef.current = null
      zonesLayerRef.current = null
      markersLayerRef.current = null
    }
  }, [])

  // Render subtle Mashiko zone halos & clickable zone name headers (no raw GPS)
  useEffect(() => {
    const zonesLayer = zonesLayerRef.current
    if (!zonesLayer) return
    zonesLayer.clearLayers()

    for (const zone of FAIR_ZONES) {
      const isFocused = activeZone === zone.key
      const isDimmed = activeZone !== 'all' && !isFocused

      L.circle(zone.center, {
        radius: 145,
        color: zone.color,
        weight: isFocused ? 2 : 1,
        opacity: isDimmed ? 0.18 : 0.45,
        fillColor: zone.color,
        fillOpacity: isFocused ? 0.14 : isDimmed ? 0.03 : 0.08,
        interactive: false,
      }).addTo(zonesLayer)

      const labelIcon = L.divIcon({
        html: `<div class="fair-zone-label ${isFocused ? 'fair-zone-label--active' : ''} ${isDimmed ? 'fair-zone-label--dim' : ''}" style="--zone-color: ${zone.color};">${escapeHtml(zone.name[locale])}</div>`,
        className: 'fair-zone-label-wrapper',
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      })

      const zoneLabelMarker = L.marker(
        [zone.center[0] + 0.00115, zone.center[1]],
        {
          icon: labelIcon,
          interactive: true,
          keyboard: true,
          zIndexOffset: -100,
        }
      )
      zoneLabelMarker.on('click', () => {
        const map = mapRef.current
        if (!map) return
        const zoneStalls = stalls.filter((s) => s.zoneKey === zone.key)
        if (zoneStalls.length > 0) {
          const bounds = L.latLngBounds(
            zoneStalls.map((s) => [s.lat, s.lng] as [number, number])
          )
          map.fitBounds(bounds, {
            paddingTopLeft: [44, 56],
            paddingBottomRight: [68, 60],
            maxZoom: 18,
            animate: true,
            duration: 0.7,
          })
        } else {
          map.flyTo(zone.center, zone.zoom, { duration: 0.7 })
        }
      })
      zoneLabelMarker.addTo(zonesLayer)
    }

    // Add public Mashiko landmarks for geographic orientation (no raw GPS)
    for (const landmark of FAIR_PUBLIC_LANDMARKS) {
      const icon = L.divIcon({
        html: `<div class="fair-landmark-leaflet" title="${escapeHtml(landmark.note[locale])}"><span class="fair-landmark-leaflet__badge">★</span><span class="fair-landmark__text">${escapeHtml(landmark.name[locale])}</span></div>`,
        className: 'fair-zone-label-wrapper',
        iconSize: [150, 22],
        iconAnchor: [75, 11],
      })
      L.marker([landmark.lat, landmark.lng], {
        icon,
        interactive: false,
        keyboard: false,
        zIndexOffset: -50,
      }).addTo(zonesLayer)
    }
  }, [activeZone, locale, stalls])

  // Render filtered stall pins (rebuilt only when stalls, locale, or zoom>=17 threshold changes)
  useEffect(() => {
    const markersLayer = markersLayerRef.current
    const map = mapRef.current
    if (!markersLayer || !map) return
    markersLayer.clearLayers()
    markersByIdRef.current.clear()

    const supportsHover =
      typeof window !== 'undefined' &&
      window.matchMedia('(hover: hover) and (pointer: fine)').matches

    for (const stall of stalls) {
      const zoneMeta = FAIR_ZONE_MAP[stall.zoneKey]
      const zoneName = stall.zoneName[locale] || zoneMeta.name[locale]
      const potterName = localizedText(stall.potter.name, locale)
      const isSelected = stall.id === prevSelectedIdRef.current

      const marker = L.marker([stall.lat, stall.lng], {
        icon: createPinIcon(
          stall,
          zoneMeta.color,
          zoneName,
          potterName,
          isSelected,
          pinMode,
          activeCategory
        ),
        zIndexOffset: isSelected ? 500 : 10,
      })

      marker.on('click', () => {
        if (hoverTimerRef.current !== null) {
          window.clearTimeout(hoverTimerRef.current)
          hoverTimerRef.current = null
        }
        setHoverPeek(null)
        onSelectStall(stall)
      })

      if (supportsHover) {
        marker.on('mouseover', () => {
          if (hoverTimerRef.current !== null) {
            window.clearTimeout(hoverTimerRef.current)
          }
          hoverTimerRef.current = window.setTimeout(() => {
            const point = map.latLngToContainerPoint([stall.lat, stall.lng])
            setHoverPeek({ stall, x: point.x, y: point.y })
          }, HOVER_PEEK_DELAY_MS)
        })

        marker.on('mouseout', () => {
          if (hoverTimerRef.current !== null) {
            window.clearTimeout(hoverTimerRef.current)
            hoverTimerRef.current = null
          }
          setHoverPeek((prev) => (prev?.stall.id === stall.id ? null : prev))
        })
      }

      marker.addTo(markersLayer)
      markersByIdRef.current.set(stall.id, marker)
    }
  }, [stalls, locale, pinMode, activeCategory, onSelectStall])

  // O(1) active-pin toggle without recreating all Leaflet markers
  useEffect(() => {
    const prevId = prevSelectedIdRef.current
    if (prevId && prevId !== selectedStallId) {
      const prevMarker = markersByIdRef.current.get(prevId)
      if (prevMarker) {
        prevMarker.setZIndexOffset(10)
        prevMarker
          .getElement()
          ?.querySelector('.fair-pin')
          ?.classList.remove('fair-pin--active')
      }
    }

    if (selectedStallId) {
      const nextMarker = markersByIdRef.current.get(selectedStallId)
      if (nextMarker) {
        nextMarker.setZIndexOffset(500)
        nextMarker
          .getElement()
          ?.querySelector('.fair-pin')
          ?.classList.add('fair-pin--active')
      }
    }

    prevSelectedIdRef.current = selectedStallId
  }, [selectedStallId, stalls, pinMode])

  // O(1) hover-sync highlight from the desktop Visual Stroll Feed
  useEffect(() => {
    const prevId = prevHoveredIdRef.current
    if (prevId && prevId !== hoveredStallId) {
      const prevMarker = markersByIdRef.current.get(prevId)
      if (prevMarker) {
        if (prevId !== selectedStallId) {
          prevMarker.setZIndexOffset(10)
        }
        prevMarker
          .getElement()
          ?.querySelector('.fair-pin')
          ?.classList.remove('fair-pin--hovered')
      }
    }

    if (hoveredStallId) {
      const nextMarker = markersByIdRef.current.get(hoveredStallId)
      if (nextMarker) {
        if (hoveredStallId !== selectedStallId) {
          nextMarker.setZIndexOffset(450)
        }
        nextMarker
          .getElement()
          ?.querySelector('.fair-pin')
          ?.classList.add('fair-pin--hovered')
      }
    }

    prevHoveredIdRef.current = hoveredStallId
  }, [hoveredStallId, selectedStallId, stalls, pinMode])

  // Smooth flyTo when activeZone changes (skip initial mount so restored camera stays intact)
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    if (skipInitialZoneFlyRef.current) {
      skipInitialZoneFlyRef.current = false
      return
    }
    if (activeZone === 'all') {
      const overviewZoom =
        window.innerWidth < 640
          ? MASHIKO_FAIR_DEFAULT_ZOOM - 1
          : MASHIKO_FAIR_DEFAULT_ZOOM
      map.flyTo(MASHIKO_FAIR_CENTER, overviewZoom, {
        duration: 0.7,
      })
    } else {
      const zoneStalls = stalls.filter((s) => s.zoneKey === activeZone)
      if (zoneStalls.length > 0) {
        const bounds = L.latLngBounds(
          zoneStalls.map((s) => [s.lat, s.lng] as [number, number])
        )
        map.fitBounds(bounds, {
          paddingTopLeft: [44, 56],
          paddingBottomRight: [68, 60],
          maxZoom: 18,
          animate: true,
          duration: 0.7,
        })
      } else {
        const zone = FAIR_ZONE_MAP[activeZone]
        if (zone) {
          map.flyTo(zone.center, zone.zoom, { duration: 0.7 })
        }
      }
    }
  }, [activeZone, stalls])

  // Smooth pan when a specific stall is selected (skip initial mount so restored camera stays intact)
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    if (skipInitialStallFlyRef.current) {
      skipInitialStallFlyRef.current = false
      return
    }
    if (!selectedStallId) return
    const target = stalls.find((s) => s.id === selectedStallId)
    if (!target) return
    const currentZoom = map.getZoom()
    map.flyTo([target.lat, target.lng], Math.max(currentZoom, 17), {
      duration: 0.55,
    })
  }, [selectedStallId, stalls])

  const handleZoomIn = () => mapRef.current?.zoomIn()
  const handleZoomOut = () => mapRef.current?.zoomOut()
  const handleResetView = () => {
    onSelectZone('all')
    writeFairMapState({ camera: null })
    const overviewZoom =
      window.innerWidth < 640
        ? MASHIKO_FAIR_DEFAULT_ZOOM - 1
        : MASHIKO_FAIR_DEFAULT_ZOOM
    mapRef.current?.flyTo(MASHIKO_FAIR_CENTER, overviewZoom, {
      duration: 0.7,
    })
  }

  // Smart 4-way placement (above -> below -> right -> left), never clipping the Hover Peek Card
  const peekLayout = (() => {
    if (!hoverPeek || !containerRef.current) return null
    const mapW = containerRef.current.clientWidth
    const mapH = containerRef.current.clientHeight
    const isWide = mapW >= 640
    const cardW = isWide ? PEEK_CARD_WIDTH_LG : PEEK_CARD_WIDTH_SM
    const maxThumbs = isWide ? 6 : 3
    const thumbRows =
      hoverPeek.stall.potter.thumbPhotos.length > 3 && maxThumbs > 3 ? 2 : 1
    const estCardH = thumbRows === 2 ? 276 : 182
    const pad = 12

    const clampX = (rawLeft: number) =>
      Math.max(pad, Math.min(mapW - cardW - pad, rawLeft))
    const clampY = (rawTop: number) =>
      Math.max(pad, Math.min(mapH - estCardH - pad, rawTop))

    // 1. Prefer directly above the pin
    if (hoverPeek.y - 38 - estCardH >= pad) {
      return {
        maxThumbs,
        style: {
          width: `${cardW}px`,
          left: `${clampX(hoverPeek.x - cardW / 2)}px`,
          top: `${hoverPeek.y - 38}px`,
          transform: 'translateY(-100%)',
        },
      }
    }

    // 2. Otherwise below the pin if there is room
    if (hoverPeek.y + 14 + estCardH <= mapH - pad) {
      return {
        maxThumbs,
        style: {
          width: `${cardW}px`,
          left: `${clampX(hoverPeek.x - cardW / 2)}px`,
          top: `${hoverPeek.y + 14}px`,
        },
      }
    }

    // 3. Otherwise beside the pin (right or left), vertically clamped inside the map
    const fitsRight = hoverPeek.x + 84 + cardW <= mapW - pad
    const sideLeft = fitsRight
      ? hoverPeek.x + 84
      : clampX(hoverPeek.x - 84 - cardW)

    return {
      maxThumbs,
      style: {
        width: `${cardW}px`,
        left: `${sideLeft}px`,
        top: `${clampY(hoverPeek.y - estCardH / 2)}px`,
      },
    }
  })()

  const hoverPeekThumbs = hoverPeek
    ? getStallPreviewThumbs(
        hoverPeek.stall.potter,
        activeCategory,
        peekLayout?.maxThumbs ?? 6
      )
    : []

  return (
    <div
      className={`relative isolate z-10 h-full w-full rounded-2xl border border-stone-200 dark:border-stone-800 bg-[#f2ede4] dark:bg-[#1a1816] ${isDark ? 'fair-leaflet-dark' : 'fair-leaflet-light'}`}
      aria-label={t('map.ariaLabel')}
    >
      <div
        ref={containerRef}
        data-testid="fair-map-canvas"
        className="h-full w-full overflow-hidden rounded-2xl"
      />

      {/* Desktop Hover Peek Card (smart 4-way placement, pointer-events-none, desktop hover only) */}
      {hoverPeek && peekLayout ? (
        <div
          role="tooltip"
          style={peekLayout.style}
          className="pointer-events-none absolute z-[500] rounded-xl border border-stone-200/90 dark:border-stone-700 bg-white/98 dark:bg-[#1f1c19]/98 p-2.5 shadow-2xl backdrop-blur-xs"
        >
          <div className="flex items-start gap-2.5 mb-2">
            {/* Potter Portrait Avatar */}
            <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg ring-1 ring-stone-200 dark:ring-stone-700 bg-stone-200 dark:bg-stone-800">
              {hoverPeek.stall.potter.imageUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={toThumbUrl(hoverPeek.stall.potter.imageUrl, 96)}
                  alt=""
                  loading="eager"
                  decoding="async"
                  className="h-full w-full object-cover"
                />
              ) : null}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0 text-[10px] font-medium text-stone-500 dark:text-stone-400">
                  <span
                    aria-hidden="true"
                    className="h-2 w-2 rounded-full shrink-0"
                    style={{
                      backgroundColor:
                        FAIR_ZONE_MAP[hoverPeek.stall.zoneKey].color,
                    }}
                  />
                  <span className="truncate">
                    {hoverPeek.stall.zoneName[locale]}
                  </span>
                </div>
                {hoverPeek.stall.potter.inStockCount > 0 ? (
                  <span className="shrink-0 rounded-md bg-stone-100 dark:bg-stone-800 px-1.5 py-0.5 text-[10px] font-medium text-stone-600 dark:text-stone-300 tabular-nums">
                    {hoverPeek.stall.potter.inStockCount}
                  </span>
                ) : null}
              </div>

              <div className="mt-0.5 flex items-baseline gap-2 min-w-0">
                <p className="text-sm font-serif font-semibold text-stone-900 dark:text-stone-100 leading-snug truncate">
                  {localizedText(hoverPeek.stall.potter.name, locale)}
                </p>
                {hoverPeek.stall.potter.style ? (
                  <span className="shrink-0 max-w-[110px] truncate text-[11px] font-medium text-[#8a4120] dark:text-[#e69a74]">
                    {shortStyleLabel(
                      localizedText(hoverPeek.stall.potter.style, locale)
                    )}
                  </span>
                ) : null}
              </div>
            </div>
          </div>

          {hoverPeekThumbs.length > 0 ? (
            <div className="grid grid-cols-3 gap-1.5">
              {hoverPeekThumbs.map((src) => (
                <div
                  key={src}
                  className="aspect-square overflow-hidden rounded-md bg-stone-100 dark:bg-stone-800 border border-stone-200/70 dark:border-stone-700/70"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={toThumbUrl(src, 160)}
                    alt=""
                    loading="eager"
                    decoding="async"
                    className="h-full w-full object-cover"
                  />
                </div>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Minimal Floating Zoom & North Compass Controls */}
      <div className="absolute right-3 top-3 z-[450] flex flex-col gap-1.5">
        <div
          role="img"
          aria-label={locale === 'en' ? 'North' : '北'}
          title={locale === 'en' ? 'North' : '北'}
          className="inline-flex h-9 w-9 flex-col items-center justify-center rounded-lg border border-stone-200 dark:border-stone-700 bg-white/95 dark:bg-[#201d1a]/95 text-stone-800 dark:text-stone-100 shadow-sm select-none"
        >
          <svg className="h-3.5 w-3.5" viewBox="0 0 16 16" aria-hidden="true">
            <polygon points="8,1 12,9 8,7.2 4,9" fill="#9A4D2A" />
            <polygon
              points="8,15 11,9.5 8,11 5,9.5"
              className="fill-stone-400 dark:fill-stone-500"
            />
          </svg>
          <span className="text-[9px] font-bold leading-none tracking-tight text-stone-700 dark:text-stone-200">
            N
          </span>
        </div>
        <button
          type="button"
          onClick={handleZoomIn}
          aria-label={t('map.zoomIn')}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-stone-200 dark:border-stone-700 bg-white/95 dark:bg-[#201d1a]/95 text-stone-800 dark:text-stone-100 shadow-sm hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors cursor-pointer"
        >
          <span className="text-base font-semibold leading-none">+</span>
        </button>
        <button
          type="button"
          onClick={handleZoomOut}
          aria-label={t('map.zoomOut')}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-stone-200 dark:border-stone-700 bg-white/95 dark:bg-[#201d1a]/95 text-stone-800 dark:text-stone-100 shadow-sm hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors cursor-pointer"
        >
          <span className="text-base font-semibold leading-none">−</span>
        </button>
      </div>

      {/* Reset Overview Button */}
      <div className="absolute left-3 bottom-3 z-[450]">
        <button
          type="button"
          onClick={handleResetView}
          className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 dark:border-stone-700 bg-white/95 dark:bg-[#201d1a]/95 px-3 py-1.5 text-xs font-medium text-stone-700 dark:text-stone-200 shadow-sm hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors cursor-pointer"
        >
          <svg
            className="h-3.5 w-3.5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="9" />
            <circle cx="12" cy="12" r="2.5" />
          </svg>
          <span>{t('filters.resetView')}</span>
        </button>
      </div>
    </div>
  )
}
