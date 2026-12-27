import type { Locale } from '@/types/i18n'
import { cmToInches, type MeasurementUnit } from '@/lib/catalog/ceramicCare'

interface ScaleReferenceProps {
  widthCm?: number | null
  heightCm?: number | null
  locale: Locale
  unit?: MeasurementUnit
}

const LABELS: Record<
  Locale,
  { heading: string; mugMetric: string; mugImperial: string; piece: string }
> = {
  en: {
    heading: 'Scale Reference',
    mugMetric: 'Standard Mug (9 cm)',
    mugImperial: 'Standard Mug (3.5 in)',
    piece: 'This Piece',
  },
  ja: {
    heading: 'サイズ感の目安',
    mugMetric: '標準的なマグカップ (9 cm)',
    mugImperial: '標準的なマグカップ (3.5 in)',
    piece: 'この作品',
  },
  zh: {
    heading: '尺寸参考',
    mugMetric: '标准马克杯 (9 cm)',
    mugImperial: '标准马克杯 (3.5 in)',
    piece: '本作品',
  },
}

export default function ScaleReference({
  widthCm,
  heightCm,
  locale,
  unit = 'metric',
}: ScaleReferenceProps) {
  const h = typeof heightCm === 'number' && heightCm > 0 ? heightCm : null
  const w = typeof widthCm === 'number' && widthCm > 0 ? widthCm : null
  if (!h && !w) return null

  const pieceH = h ?? w ?? 9
  const pieceW = w ?? h ?? 9
  const maxDim = Math.max(pieceH, pieceW, 12)
  const scale = 64 / maxDim

  const mugH = Math.round(9 * scale)
  const mugW = Math.round(8 * scale)
  const itemH = Math.max(12, Math.round(pieceH * scale))
  const itemW = Math.max(12, Math.round(pieceW * scale))
  const copy = LABELS[locale]
  const mugLabel = unit === 'imperial' ? copy.mugImperial : copy.mugMetric
  const pieceDims =
    unit === 'imperial'
      ? `${cmToInches(pieceW)} × ${cmToInches(pieceH)} in`
      : `${pieceW} × ${pieceH} cm`

  return (
    <div className="mt-4 rounded-lg border border-stone-200 dark:border-stone-800 bg-stone-50/60 dark:bg-[#1c1916] p-3.5">
      <p className="text-[11px] font-semibold uppercase tracking-widest text-stone-500 dark:text-stone-400 mb-2.5">
        {copy.heading}
      </p>
      <div className="flex items-end gap-6">
        <div className="flex flex-col items-center gap-1">
          <svg
            width={Math.max(40, mugW + 14)}
            height={76}
            viewBox={`0 0 ${Math.max(40, mugW + 14)} 76`}
            className="text-stone-400 dark:text-stone-500"
            aria-hidden="true"
          >
            <rect
              x={4}
              y={72 - mugH}
              width={mugW}
              height={mugH}
              rx={3}
              fill="none"
              stroke="currentColor"
              strokeWidth={1.5}
              strokeDasharray="3 2"
            />
            <path
              d={`M ${4 + mugW} ${72 - mugH + 6} h 5 a 4 4 0 0 1 0 12 h -5`}
              fill="none"
              stroke="currentColor"
              strokeWidth={1.5}
            />
          </svg>
          <span className="text-[11px] text-stone-500 dark:text-stone-400 text-center">
            {mugLabel}
          </span>
        </div>

        <div className="flex flex-col items-center gap-1">
          <svg
            width={Math.max(40, itemW + 8)}
            height={76}
            viewBox={`0 0 ${Math.max(40, itemW + 8)} 76`}
            className="text-[#9A4D2A] dark:text-[#e39169]"
            aria-hidden="true"
          >
            <rect
              x={4}
              y={72 - itemH}
              width={itemW}
              height={itemH}
              rx={4}
              fill="currentColor"
              fillOpacity={0.14}
              stroke="currentColor"
              strokeWidth={1.75}
            />
          </svg>
          <span className="text-[11px] font-medium text-stone-700 dark:text-stone-300 text-center tabular-nums">
            {copy.piece} ({pieceDims})
          </span>
        </div>
      </div>
    </div>
  )
}
