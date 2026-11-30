'use client'

import { useState, FormEvent } from 'react'
import { useTranslations } from 'next-intl'
import { useToast } from '@/components/ui/Toast'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

interface FormErrors {
  name?: string
  email?: string
  message?: string
}

export default function ContactClient() {
  const t = useTranslations('pages.contact.form')
  const { success, error: toastError } = useToast()

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [topic, setTopic] = useState('piece')
  const [message, setMessage] = useState('')
  const [errors, setErrors] = useState<FormErrors>({})
  const [submitted, setSubmitted] = useState(false)

  const validate = (): FormErrors => {
    const next: FormErrors = {}
    if (!name.trim()) {
      next.name = t('validation.nameRequired')
    }
    if (!EMAIL_RE.test(email.trim())) {
      next.email = t('validation.emailInvalid')
    }
    if (message.trim().length < 10) {
      next.message = t('validation.messageTooShort')
    }
    return next
  }

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const nextErrors = validate()
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      const firstError =
        nextErrors.name ?? nextErrors.email ?? nextErrors.message
      if (firstError) toastError(firstError)
      return
    }

    setErrors({})
    setSubmitted(true)
    success(t('successToast'))
    setName('')
    setEmail('')
    setTopic('piece')
    setMessage('')
  }

  return (
    <div className="rounded-lg border border-gray-200 bg-white p-6 sm:p-8 shadow-xs">
      {submitted && (
        <div
          role="status"
          className="mb-6 rounded-md border border-emerald-200 bg-emerald-50 p-4 text-emerald-900"
        >
          <p className="font-semibold text-sm">{t('successBannerTitle')}</p>
          <p className="text-sm mt-1 text-emerald-800">
            {t('successBannerBody')}
          </p>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <div>
          <label
            htmlFor="contact-name"
            className="block text-sm font-medium text-gray-800 mb-1.5"
          >
            {t('nameLabel')}
          </label>
          <input
            id="contact-name"
            type="text"
            value={name}
            onChange={(e) => {
              setName(e.target.value)
              if (errors.name)
                setErrors((prev) => ({ ...prev, name: undefined }))
            }}
            placeholder={t('namePlaceholder')}
            aria-invalid={errors.name ? 'true' : undefined}
            className="w-full px-3.5 py-2.5 border border-gray-300 rounded-md text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-gray-900"
          />
          {errors.name && (
            <p role="alert" className="mt-1.5 text-sm text-red-700">
              {errors.name}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="contact-email"
            className="block text-sm font-medium text-gray-800 mb-1.5"
          >
            {t('emailLabel')}
          </label>
          <input
            id="contact-email"
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value)
              if (errors.email)
                setErrors((prev) => ({ ...prev, email: undefined }))
            }}
            placeholder={t('emailPlaceholder')}
            aria-invalid={errors.email ? 'true' : undefined}
            className="w-full px-3.5 py-2.5 border border-gray-300 rounded-md text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-gray-900"
          />
          {errors.email && (
            <p role="alert" className="mt-1.5 text-sm text-red-700">
              {errors.email}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="contact-topic"
            className="block text-sm font-medium text-gray-800 mb-1.5"
          >
            {t('topicLabel')}
          </label>
          <select
            id="contact-topic"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            className="w-full px-3.5 py-2.5 border border-gray-300 rounded-md bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-gray-900"
          >
            <option value="piece">{t('topics.piece')}</option>
            <option value="order">{t('topics.order')}</option>
            <option value="wholesale">{t('topics.wholesale')}</option>
            <option value="other">{t('topics.other')}</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="contact-message"
            className="block text-sm font-medium text-gray-800 mb-1.5"
          >
            {t('messageLabel')}
          </label>
          <textarea
            id="contact-message"
            rows={5}
            value={message}
            onChange={(e) => {
              setMessage(e.target.value)
              if (errors.message)
                setErrors((prev) => ({ ...prev, message: undefined }))
            }}
            placeholder={t('messagePlaceholder')}
            aria-invalid={errors.message ? 'true' : undefined}
            className="w-full px-3.5 py-2.5 border border-gray-300 rounded-md text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-gray-900"
          />
          {errors.message && (
            <p role="alert" className="mt-1.5 text-sm text-red-700">
              {errors.message}
            </p>
          )}
        </div>

        <button
          type="submit"
          className="w-full sm:w-auto px-6 py-2.5 rounded-md bg-gray-900 text-white font-medium hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-gray-900 focus:ring-offset-2 transition-colors cursor-pointer"
        >
          {t('submitButton')}
        </button>
      </form>
    </div>
  )
}
