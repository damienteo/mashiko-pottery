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
  const [isSubmitting, setIsSubmitting] = useState(false)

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

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (isSubmitting) return
    const nextErrors = validate()
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      const firstError =
        nextErrors.name ?? nextErrors.email ?? nextErrors.message
      if (firstError) toastError(firstError)
      return
    }

    setErrors({})
    setIsSubmitting(true)
    try {
      const res = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          topic,
          message: message.trim(),
        }),
      })
      if (!res.ok) throw new Error('Inquiry failed')
      setSubmitted(true)
      success(t('successToast'))
      setName('')
      setEmail('')
      setTopic('piece')
      setMessage('')
    } catch {
      toastError(t('submitError'))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#201d1a] p-6 sm:p-8">
      {submitted && (
        <div
          role="status"
          className="mb-6 rounded-md border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 p-4 text-emerald-900 dark:text-emerald-200"
        >
          <p className="font-semibold text-sm">{t('successBannerTitle')}</p>
          <p className="text-sm mt-1 text-emerald-800 dark:text-emerald-300">
            {t('successBannerBody')}
          </p>
        </div>
      )}

      <form
        onSubmit={(e) => void handleSubmit(e)}
        noValidate
        className="space-y-5"
      >
        <div>
          <label
            htmlFor="contact-name"
            className="block text-sm font-medium text-stone-800 dark:text-stone-200 mb-1.5"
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
            className="w-full h-10 px-3 border border-stone-300 dark:border-stone-700 rounded-md bg-white dark:bg-[#161412] text-sm text-stone-900 dark:text-stone-100 placeholder:text-stone-400 dark:placeholder:text-stone-500 focus:outline-none focus:ring-2 focus:ring-stone-900 dark:focus:ring-stone-300 focus:border-stone-900 dark:focus:border-stone-300"
          />
          {errors.name && (
            <p
              role="alert"
              className="mt-1.5 text-sm text-red-700 dark:text-red-400"
            >
              {errors.name}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="contact-email"
            className="block text-sm font-medium text-stone-800 dark:text-stone-200 mb-1.5"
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
            className="w-full h-10 px-3 border border-stone-300 dark:border-stone-700 rounded-md bg-white dark:bg-[#161412] text-sm text-stone-900 dark:text-stone-100 placeholder:text-stone-400 dark:placeholder:text-stone-500 focus:outline-none focus:ring-2 focus:ring-stone-900 dark:focus:ring-stone-300 focus:border-stone-900 dark:focus:border-stone-300"
          />
          {errors.email && (
            <p
              role="alert"
              className="mt-1.5 text-sm text-red-700 dark:text-red-400"
            >
              {errors.email}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="contact-topic"
            className="block text-sm font-medium text-stone-800 dark:text-stone-200 mb-1.5"
          >
            {t('topicLabel')}
          </label>
          <select
            id="contact-topic"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            className="w-full px-3 py-2 border border-stone-300 dark:border-stone-700 rounded-md bg-white dark:bg-[#161412] text-sm leading-5 text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-stone-900 dark:focus:ring-stone-300 focus:border-stone-900 dark:focus:border-stone-300"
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
            className="block text-sm font-medium text-stone-800 dark:text-stone-200 mb-1.5"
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
            className="w-full px-3 py-2.5 border border-stone-300 dark:border-stone-700 rounded-md bg-white dark:bg-[#161412] text-sm text-stone-900 dark:text-stone-100 placeholder:text-stone-400 dark:placeholder:text-stone-500 focus:outline-none focus:ring-2 focus:ring-stone-900 dark:focus:ring-stone-300 focus:border-stone-900 dark:focus:border-stone-300"
          />
          {errors.message && (
            <p
              role="alert"
              className="mt-1.5 text-sm text-red-700 dark:text-red-400"
            >
              {errors.message}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full sm:w-auto h-10 px-6 rounded-md bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 text-sm font-medium hover:bg-stone-800 dark:hover:bg-stone-200 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-stone-900 dark:focus:ring-stone-300 focus:ring-offset-2 dark:focus:ring-offset-[#201d1a] transition-colors cursor-pointer"
        >
          {t('submitButton')}
        </button>
      </form>
    </div>
  )
}
