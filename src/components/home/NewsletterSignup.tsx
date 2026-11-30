import { getTranslations } from 'next-intl/server'
import NewsletterForm from './NewsletterForm'

export default async function NewsletterSignup() {
  const t = await getTranslations()

  return (
    <section className="bg-gray-50 border-t border-gray-200 py-14 px-4 sm:px-6 lg:px-8">
      <div className="max-w-lg mx-auto text-center">
        <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mb-3">
          {t('newsletter.title')}
        </h2>
        <p className="text-gray-600 mb-6 leading-relaxed">
          {t('newsletter.description')}
        </p>
        <NewsletterForm />
      </div>
    </section>
  )
}
