import { useTranslations } from 'next-intl'

export default function RegisterEmailSentClient() {
  const t = useTranslations()

  return (
    <div className="max-w-md mx-auto my-16 p-8 border border-stone-200 dark:border-stone-800 rounded shadow-sm bg-white dark:bg-[#201d1a]">
      <h1 className="text-2xl font-bold text-stone-900 dark:text-stone-100 mb-4">
        {t('register.emailSent.title')}
      </h1>
      <p className="text-gray-700 dark:text-stone-300 mb-6">
        {t('register.emailSent.instructions')}
      </p>
    </div>
  )
}
