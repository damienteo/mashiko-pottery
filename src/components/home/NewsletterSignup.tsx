import { getTranslations } from 'next-intl/server'
import NewsletterForm from './NewsletterForm'

export default async function NewsletterSignup() {
  const t = await getTranslations()

  return (
    <section className="bg-[#faf7f2] dark:bg-[#161412] border-t border-stone-200 dark:border-stone-800 py-14 px-4 sm:px-6 lg:px-8">
      <div className="max-w-lg mx-auto text-center">
        <h2 className="text-2xl md:text-3xl font-serif font-semibold text-stone-900 dark:text-stone-100 mb-3">
          {t('newsletter.title')}
        </h2>
        <p className="text-stone-600 dark:text-stone-400 mb-6 leading-relaxed">
          {t('newsletter.description')}
        </p>
        <NewsletterForm />
      </div>
    </section>
  )
}
