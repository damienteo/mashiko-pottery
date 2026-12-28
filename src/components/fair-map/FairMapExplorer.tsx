'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import dynamic from 'next/dynamic'
import { useTranslations } from 'next-intl'
import Breadcrumb from '@/components/ui/Breadcrumb'
import SmartImage from '@/components/ui/SmartImage'
import FairPotterPreviewCard from './FairPotterPreviewCard'
import FairZoneListView from './FairZoneListView'
import { FAIR_ZONES, FAIR_ZONE_MAP } from '@/constants/fairZones'
import {
  PRODUCT_CATEGORIES,
  productCategoryLabel,
} from '@/constants/productCategories'
import { localizedText } from '@/lib/catalog/serialize'
import { expandFairStalls } from '@/lib/catalog/slimPayload'
import { isR2MediaUrl, toR2ThumbUrl } from '@/lib/r2/urls'
import {
  extractCategoryOptions,
  extractStyleOptions,
  filterFairStalls,
  getStallPreviewThumbs,
  shortStyleLabel,
} from '@/lib/fairMap/filterStalls'
import {
  readFairMapState,
  writeFairMapState,
} from '@/lib/fairMap/mapSessionState'
import {
  logFairMapFilterZone,
  logFairMapSelectStall,
  logFairMapViewToggle,
} from '@/lib/analytics'
import type { FairStallItem, FairZoneKey } from '@/types/fairMap'
import type { Locale } from '@/types/i18n'

const LeafletFairMap = dynamic(() => import('./LeafletFairMap'), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center rounded-2xl border border-stone-200 dark:border-stone-800 bg-[#f2ede4] dark:bg-[#1a1816] text-sm text-stone-500 dark:text-stone-400">
      <span className="animate-pulse">…</span>
    </div>
  ),
})

function toCardThumbUrl(url: string): string {
  if (isR2MediaUrl(url)) {
    return toR2ThumbUrl(url)
  }
  if (!url.includes('res.cloudinary.com') || !url.includes('/upload/')) {
    return url
  }
  return url.replace(
    '/upload/',
    '/upload/f_auto,q_auto:eco,w_200,h_200,c_fill,g_auto/'
  )
}

interface FairMapExplorerProps {
  stalls: FairStallItem[]
  cloudinaryBase?: string
  locale: Locale
}

type ViewMode = 'map' | 'list'

export default function FairMapExplorer({
  stalls: rawStalls,
  cloudinaryBase,
  locale,
}: FairMapExplorerProps) {
  const stalls = useMemo(
    () => expandFairStalls(rawStalls, cloudinaryBase),
    [rawStalls, cloudinaryBase]
  )
  const t = useTranslations('fairMap')
  const tProduct = useTranslations('product')
  const tCategory = useTranslations('products.categories')

  const [viewMode, setViewMode] = useState<ViewMode>('map')
  const [activeZone, setActiveZone] = useState<FairZoneKey | 'all'>('all')
  const [selectedStyle, setSelectedStyle] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('')
  const [selectedStallId, setSelectedStallId] = useState<string | null>(null)
  const [hoveredStallId, setHoveredStallId] = useState<string | null>(null)
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false)
  const [hasHydratedState, setHasHydratedState] = useState(false)

  // Restore previous filters, view mode, and selected potter on Back navigation
  useEffect(() => {
    const saved = readFairMapState()
    if (saved.viewMode) setViewMode(saved.viewMode)
    if (saved.activeZone) setActiveZone(saved.activeZone)
    if (typeof saved.selectedStyle === 'string') {
      setSelectedStyle(saved.selectedStyle)
    }
    if (typeof saved.selectedCategory === 'string') {
      setSelectedCategory(saved.selectedCategory)
    }
    if (typeof saved.selectedStallId === 'string') {
      setSelectedStallId(saved.selectedStallId)
      setMobileSheetOpen(true)
    }
    setHasHydratedState(true)
  }, [])

  // Persist explorer state whenever filters, view mode, or selection change
  useEffect(() => {
    if (!hasHydratedState) return
    writeFairMapState({
      viewMode,
      activeZone,
      selectedStyle,
      selectedCategory,
      selectedStallId,
    })
  }, [
    hasHydratedState,
    viewMode,
    activeZone,
    selectedStyle,
    selectedCategory,
    selectedStallId,
  ])

  const styleOptions = useMemo(
    () => extractStyleOptions(stalls, locale),
    [stalls, locale]
  )

  const categoryOptions = useMemo(
    () => extractCategoryOptions(stalls, PRODUCT_CATEGORIES),
    [stalls]
  )

  const filteredStalls = useMemo(
    () =>
      filterFairStalls(stalls, {
        zone: activeZone,
        style: selectedStyle,
        category: selectedCategory,
      }),
    [stalls, activeZone, selectedStyle, selectedCategory]
  )

  const zoneCounts = useMemo(() => {
    const counts: Record<FairZoneKey, number> = {
      jonaizaka: 0,
      kyohan: 0,
      iseki: 0,
      kenmoku: 0,
      satoyama: 0,
    }
    const withoutZoneFilter = filterFairStalls(stalls, {
      zone: 'all',
      style: selectedStyle,
      category: selectedCategory,
    })
    for (const s of withoutZoneFilter) {
      counts[s.zoneKey] += 1
    }
    return counts
  }, [stalls, selectedStyle, selectedCategory])

  const selectedStall = useMemo(
    () => filteredStalls.find((s) => s.id === selectedStallId) ?? null,
    [filteredStalls, selectedStallId]
  )

  const hasActiveFilters =
    activeZone !== 'all' || selectedStyle !== '' || selectedCategory !== ''

  const handleSelectStall = useCallback(
    (stall: FairStallItem) => {
      setSelectedStallId(stall.id)
      setMobileSheetOpen(true)
      logFairMapSelectStall({
        potterId: stall.potterId,
        potterName: localizedText(stall.potter.name, locale),
        zoneKey: stall.zoneKey,
      })
    },
    [locale]
  )

  const handleSelectZone = useCallback((zone: FairZoneKey | 'all') => {
    setActiveZone(zone)
    logFairMapFilterZone(zone)
  }, [])

  const handleResetFilters = useCallback(() => {
    setActiveZone('all')
    setSelectedStyle('')
    setSelectedCategory('')
  }, [])

  const handleShowOnMap = useCallback((stall: FairStallItem) => {
    setViewMode('map')
    setActiveZone(stall.zoneKey)
    setSelectedStallId(stall.id)
    setMobileSheetOpen(true)
  }, [])

  // Keep mobile bottom sheet open if a stall is selected when resizing down below lg
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return
    const mq = window.matchMedia('(max-width: 1023px)')
    const syncSheet = () => {
      if (mq.matches && selectedStallId) {
        setMobileSheetOpen(true)
      }
    }
    mq.addEventListener('change', syncSheet)
    return () => mq.removeEventListener('change', syncSheet)
  }, [selectedStallId])

  // Close mobile bottom sheet on Escape key
  useEffect(() => {
    if (!mobileSheetOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileSheetOpen(false)
        setSelectedStallId(null)
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [mobileSheetOpen])

  return (
    <section className="py-8 sm:py-10 bg-[#faf7f2] dark:bg-[#161412]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Breadcrumb
          items={[
            { label: tProduct('home'), href: `/${locale}` },
            { label: t('breadcrumb') },
          ]}
          className="mb-4"
        />

        {/* Page Header + View Mode Toggle */}
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4 pb-6 mb-6 border-b border-stone-200 dark:border-stone-800">
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9A4D2A] dark:text-[#d47b52]">
                {t('eyebrow')}
              </p>
              <span className="inline-flex items-center rounded-full bg-stone-200/80 dark:bg-stone-800 px-2.5 py-0.5 text-[11px] font-medium text-stone-700 dark:text-stone-300">
                {t('seasonBadge')}
              </span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-serif font-semibold text-stone-900 dark:text-stone-100 leading-tight">
              {t('title')}
            </h1>
            <p className="mt-2 text-sm sm:text-base text-stone-600 dark:text-stone-400 leading-relaxed">
              {t('subtitle')}
            </p>
          </div>

          {/* Map / Zone List View Toggle */}
          <div
            role="group"
            aria-label={t('viewToggle.map')}
            className="inline-flex self-start lg:self-auto rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1f1c19] p-1 shadow-xs shrink-0"
          >
            <button
              type="button"
              onClick={() => {
                setViewMode('map')
                logFairMapViewToggle('map')
              }}
              aria-pressed={viewMode === 'map'}
              className={`inline-flex items-center gap-1.5 min-h-10 rounded-lg px-3.5 py-2 text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                viewMode === 'map'
                  ? 'bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900'
                  : 'text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-stone-100'
              }`}
            >
              <svg
                className="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21" />
                <line x1="9" y1="3" x2="9" y2="18" />
                <line x1="15" y1="6" x2="15" y2="21" />
              </svg>
              <span>{t('viewToggle.map')}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setViewMode('list')
                logFairMapViewToggle('list')
              }}
              aria-pressed={viewMode === 'list'}
              className={`inline-flex items-center gap-1.5 min-h-10 rounded-lg px-3.5 py-2 text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900'
                  : 'text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-stone-100'
              }`}
            >
              <svg
                className="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <line x1="8" y1="6" x2="21" y2="6" />
                <line x1="8" y1="12" x2="21" y2="12" />
                <line x1="8" y1="18" x2="21" y2="18" />
                <line x1="3" y1="6" x2="3.01" y2="6" />
                <line x1="3" y1="12" x2="3.01" y2="12" />
                <line x1="3" y1="18" x2="3.01" y2="18" />
              </svg>
              <span>{t('viewToggle.list')}</span>
            </button>
          </div>
        </div>

        {/* Trilingual Filter Bar */}
        <div className="mb-6 rounded-2xl border border-stone-200 dark:border-stone-800 bg-white/90 dark:bg-[#1f1c19]/90 p-4 space-y-3.5 shadow-xs">
          {/* Zone Chips (clicking pans/zooms map + filters) */}
          <div
            className="flex flex-nowrap overflow-x-auto sm:flex-wrap items-center gap-2 pb-1 thumbnail-scroll"
            role="group"
            aria-label={t('filters.zoneLabel')}
          >
            <button
              type="button"
              onClick={() => handleSelectZone('all')}
              aria-pressed={activeZone === 'all'}
              className={`shrink-0 inline-flex items-center gap-1.5 min-h-10 sm:min-h-9 px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                activeZone === 'all'
                  ? 'bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900'
                  : 'bg-stone-100 text-stone-700 hover:bg-stone-200 dark:bg-stone-800 dark:text-stone-300 dark:hover:bg-stone-700'
              }`}
            >
              <span>{t('filters.allZones')}</span>
              <span className="opacity-75 tabular-nums">({stalls.length})</span>
            </button>

            {FAIR_ZONES.map((zone) => {
              const isSelected = activeZone === zone.key
              return (
                <button
                  key={zone.key}
                  type="button"
                  onClick={() => handleSelectZone(zone.key)}
                  aria-pressed={isSelected}
                  className={`shrink-0 inline-flex items-center gap-2 min-h-10 sm:min-h-9 px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900'
                      : 'bg-stone-100 text-stone-700 hover:bg-stone-200 dark:bg-stone-800 dark:text-stone-300 dark:hover:bg-stone-700'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className="h-2.5 w-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: zone.color }}
                  />
                  <span>{zone.name[locale]}</span>
                  <span className="opacity-75 tabular-nums">
                    ({zoneCounts[zone.key]})
                  </span>
                </button>
              )
            })}
          </div>

          {/* Glaze / Style + Pottery Form + Live Count + Reset */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end pt-2 border-t border-stone-100 dark:border-stone-800">
            <div className="lg:col-span-4">
              <label
                htmlFor="fair-map-glaze-filter"
                className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1.5"
              >
                {t('filters.glazeLabel')}
              </label>
              <div className="relative">
                <select
                  id="fair-map-glaze-filter"
                  value={selectedStyle}
                  onChange={(e) => setSelectedStyle(e.target.value)}
                  className="fair-select w-full appearance-none rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#161412] pl-3 pr-9 py-2.5 text-sm leading-5 text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-stone-900 dark:focus:ring-stone-300 cursor-pointer"
                >
                  <option value="">{t('filters.allGlazes')}</option>
                  {styleOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <svg
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-500 dark:text-stone-400"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path
                    fillRule="evenodd"
                    d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
                    clipRule="evenodd"
                  />
                </svg>
              </div>
            </div>

            <div className="lg:col-span-4">
              <label
                htmlFor="fair-map-form-filter"
                className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1.5"
              >
                {t('filters.formLabel')}
              </label>
              <div className="relative">
                <select
                  id="fair-map-form-filter"
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="fair-select w-full appearance-none rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#161412] pl-3 pr-9 py-2.5 text-sm leading-5 text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-stone-900 dark:focus:ring-stone-300 cursor-pointer"
                >
                  <option value="">{t('filters.allForms')}</option>
                  {categoryOptions.map((cat) => (
                    <option key={cat} value={cat}>
                      {productCategoryLabel(tCategory, cat)}
                    </option>
                  ))}
                </select>
                <svg
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-500 dark:text-stone-400"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path
                    fillRule="evenodd"
                    d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
                    clipRule="evenodd"
                  />
                </svg>
              </div>
            </div>

            <div className="sm:col-span-2 lg:col-span-4 flex flex-wrap items-center justify-between lg:justify-end gap-3 min-h-10 pt-1">
              <span className="text-xs sm:text-sm font-medium text-stone-600 dark:text-stone-300 tabular-nums">
                {t('filters.showingCount', {
                  filtered: filteredStalls.length,
                  total: stalls.length,
                })}
              </span>
              {hasActiveFilters ? (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="inline-flex items-center rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-800 px-3 py-1.5 text-xs font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-700 transition-colors cursor-pointer"
                >
                  {t('filters.reset')}
                </button>
              ) : null}
            </div>
          </div>
        </div>

        {/* Main Content: Interactive Map + Side Panel (or Zone List View) */}
        {viewMode === 'map' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Map Canvas (OpenStreetMap via Leaflet) */}
            <div className="lg:col-span-8 h-[60vh] min-h-[420px] lg:h-[680px]">
              {hasHydratedState ? (
                <LeafletFairMap
                  stalls={filteredStalls}
                  selectedStallId={selectedStall?.id ?? null}
                  hoveredStallId={hoveredStallId}
                  activeZone={activeZone}
                  activeCategory={selectedCategory}
                  locale={locale}
                  onSelectStall={handleSelectStall}
                  onSelectZone={handleSelectZone}
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center rounded-2xl border border-stone-200 dark:border-stone-800 bg-[#f2ede4] dark:bg-[#1a1816] text-sm text-stone-500 dark:text-stone-400">
                  <span className="animate-pulse">…</span>
                </div>
              )}
            </div>

            {/* Desktop Side Panel */}
            <div className="hidden lg:block lg:col-span-4 lg:h-[680px]">
              {selectedStall ? (
                <FairPotterPreviewCard
                  key={selectedStall.id}
                  stall={selectedStall}
                  locale={locale}
                  initialCategory={selectedCategory}
                  onClose={() => setSelectedStallId(null)}
                />
              ) : filteredStalls.length === 0 ? (
                <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1f1c19] p-8 text-center">
                  <p className="font-serif text-lg font-semibold text-stone-900 dark:text-stone-100">
                    {t('card.noResultsTitle')}
                  </p>
                  <p className="mt-2 text-sm text-stone-600 dark:text-stone-400">
                    {t('card.noResultsDescription')}
                  </p>
                </div>
              ) : (
                <div className="flex h-[680px] flex-col rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1f1c19] overflow-hidden shadow-sm">
                  {/* Pinned Stroll Feed Header */}
                  <div className="shrink-0 px-4 py-3.5 border-b border-stone-200/80 dark:border-stone-800 bg-stone-50/80 dark:bg-[#1a1714]">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-base font-serif font-semibold text-stone-900 dark:text-stone-100">
                        {t('card.quickPickHeading')}
                      </h2>
                      <span className="rounded-full bg-stone-200/70 dark:bg-stone-800 px-2.5 py-0.5 text-[11px] font-semibold text-stone-700 dark:text-stone-300 tabular-nums">
                        {filteredStalls.length}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">
                      {t('card.emptyTitle')}
                    </p>
                  </div>

                  {/* Scrollable Visual Tent Stroll Feed */}
                  <ul
                    className="flex-1 min-h-0 overflow-y-auto p-3 space-y-2.5"
                    onMouseLeave={() => setHoveredStallId(null)}
                  >
                    {filteredStalls.map((stall) => {
                      const zoneMeta = FAIR_ZONE_MAP[stall.zoneKey]
                      const potterName = localizedText(
                        stall.potter.name,
                        locale
                      )
                      const styleLabel = stall.potter.style
                        ? shortStyleLabel(
                            localizedText(stall.potter.style, locale)
                          )
                        : ''
                      const thumb = stall.potter.imageUrl
                      const workThumbs = getStallPreviewThumbs(
                        stall.potter,
                        selectedCategory,
                        3
                      )

                      return (
                        <li
                          key={stall.id}
                          style={{
                            contentVisibility: 'auto',
                            containIntrinsicSize: '340px 168px',
                          }}
                        >
                          <button
                            type="button"
                            onClick={() => handleSelectStall(stall)}
                            onMouseEnter={() => setHoveredStallId(stall.id)}
                            onFocus={() => setHoveredStallId(stall.id)}
                            onBlur={() =>
                              setHoveredStallId((prev) =>
                                prev === stall.id ? null : prev
                              )
                            }
                            className="group w-full rounded-xl border border-stone-200/80 dark:border-stone-800 bg-stone-50/60 dark:bg-[#161412]/70 p-2.5 text-left hover:border-[#9A4D2A]/50 dark:hover:border-[#d47b52]/60 hover:bg-stone-100/70 dark:hover:bg-stone-800/50 transition-colors cursor-pointer"
                          >
                            <div className="flex items-center gap-2.5 mb-2">
                              <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-lg ring-1 ring-stone-200 dark:ring-stone-700 bg-stone-200 dark:bg-stone-800">
                                {thumb ? (
                                  <SmartImage
                                    src={toR2ThumbUrl(thumb)}
                                    alt={potterName}
                                    fill
                                    sizes="36px"
                                    className="object-cover"
                                  />
                                ) : null}
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5 text-[10px] font-medium text-stone-500 dark:text-stone-400">
                                  <span
                                    aria-hidden="true"
                                    className="h-2 w-2 rounded-full shrink-0"
                                    style={{ backgroundColor: zoneMeta.color }}
                                  />
                                  <span className="truncate">
                                    {stall.zoneName[locale]}
                                  </span>
                                </div>
                                <div className="flex items-baseline justify-between gap-2">
                                  <p className="text-sm font-serif font-semibold text-stone-900 dark:text-stone-100 truncate">
                                    {potterName}
                                  </p>
                                  {styleLabel ? (
                                    <span className="shrink-0 max-w-[110px] truncate text-[10px] font-medium text-[#8a4120] dark:text-[#e69a74]">
                                      {styleLabel}
                                    </span>
                                  ) : null}
                                </div>
                              </div>
                            </div>

                            {workThumbs.length > 0 ? (
                              <div className="grid grid-cols-3 gap-1.5">
                                {workThumbs.map((src) => (
                                  <div
                                    key={src}
                                    className="aspect-square overflow-hidden rounded-md bg-stone-200 dark:bg-stone-800 border border-stone-200/70 dark:border-stone-700/70"
                                  >
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img
                                      src={toCardThumbUrl(src)}
                                      alt=""
                                      loading="lazy"
                                      decoding="async"
                                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                                    />
                                  </div>
                                ))}
                              </div>
                            ) : null}
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                </div>
              )}
            </div>
          </div>
        ) : (
          <FairZoneListView
            stalls={filteredStalls}
            locale={locale}
            onShowOnMap={handleShowOnMap}
          />
        )}
      </div>

      {/* Mobile Bottom Sheet Preview Card */}
      {viewMode === 'map' && selectedStall && mobileSheetOpen ? (
        <div
          className="fixed inset-0 z-40 lg:hidden flex flex-col justify-end"
          role="dialog"
          aria-modal="true"
          aria-label={localizedText(selectedStall.potter.name, locale)}
        >
          <div
            className="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
            onClick={() => {
              setMobileSheetOpen(false)
              setSelectedStallId(null)
            }}
          />
          <div className="relative z-10 flex flex-col max-h-[88dvh] rounded-t-3xl bg-[#faf7f2] dark:bg-[#161412] p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-2xl border-t border-stone-200 dark:border-stone-800">
            <div className="mx-auto mb-2.5 h-1.5 w-12 shrink-0 rounded-full bg-stone-300 dark:bg-stone-700" />
            <FairPotterPreviewCard
              key={selectedStall.id}
              stall={selectedStall}
              locale={locale}
              initialCategory={selectedCategory}
              compact
              onClose={() => {
                setMobileSheetOpen(false)
                setSelectedStallId(null)
              }}
            />
          </div>
        </div>
      ) : null}
    </section>
  )
}
