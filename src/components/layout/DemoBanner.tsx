import { getTranslations } from 'next-intl/server'

export default async function DemoBanner() {
  const t = await getTranslations('common')

  return (
    <div
      role="note"
      className="bg-stone-100 text-stone-700 text-xs sm:text-sm py-2 px-4 text-center border-b border-stone-200"
    >
      <p className="max-w-7xl mx-auto flex items-center justify-center gap-2 font-medium tracking-wide">
        <span
          className="inline-block h-1.5 w-1.5 rounded-full bg-[#9A4D2A] shrink-0"
          aria-hidden="true"
        />
        <span>{t('demoBanner')}</span>
      </p>
    </div>
  )
}
