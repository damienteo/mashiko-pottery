import { getTranslations } from 'next-intl/server'

export default async function DemoBanner() {
  const t = await getTranslations('common')

  return (
    <div
      role="note"
      className="bg-gray-900 text-gray-100 text-xs sm:text-sm py-2 px-4 text-center border-b border-gray-800"
    >
      <p className="max-w-7xl mx-auto font-medium tracking-wide">
        {t('demoBanner')}
      </p>
    </div>
  )
}
