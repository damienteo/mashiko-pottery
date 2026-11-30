'use client'

import { useTranslations } from 'next-intl'
import { useForm } from 'react-hook-form'
import * as yup from 'yup'
import { yupResolver } from '@hookform/resolvers/yup'
import { useState } from 'react'

import Button from '@/components/ui/Button'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import {
  signInWithPasswordOrOtp,
  selectAuthError,
} from '@/store/user/authSlice'

interface Props {
  callback: string
}

interface FormData {
  email: string
  callback?: string
}

const schema = yup.object({
  email: yup
    .string()
    .required('validation.email.required')
    .email('validation.email.invalid'),
})

// TODO:
// Client-side cooldown on submission
// API rate limitting
// CAPCHA

export default function LoginClient({ callback }: Props) {
  const t = useTranslations('common')
  const dispatch = useAppDispatch()
  const authError = useAppSelector(selectAuthError)
  const [emailSent, setEmailSent] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: yupResolver(schema),
  })

  const onSubmit = async (data: FormData) => {
    const result = await dispatch(
      signInWithPasswordOrOtp({ email: data.email, callback })
    )
    if (signInWithPasswordOrOtp.fulfilled.match(result)) {
      setEmailSent(true)
    }
  }

  return (
    <div className="px-4 py-10 sm:py-16">
      <div className="max-w-md mx-auto p-6 sm:p-8 border border-stone-200 rounded-lg shadow-sm bg-white">
        <p className="text-xs font-semibold uppercase tracking-widest text-stone-500 mb-2">
          {t('site.title')}
        </p>
        <h1 className="text-2xl font-serif font-semibold text-stone-900 mb-6">
          {t('login.title')}
        </h1>

        {emailSent && (
          <div className="text-center space-y-4">
            <p>
              {t('login.magicLinkSent')} {t('login.checkYourInbox')}
            </p>
          </div>
        )}
        <form
          onSubmit={(e) => {
            void handleSubmit(onSubmit)(e)
          }}
          className="space-y-4"
          autoComplete="on"
        >
          <div>
            <label htmlFor="email" className="block mb-1">
              {t('login.email')}
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              {...register('email')}
              className={`w-full p-2 border rounded ${errors.email ? 'border-red-600' : ''}`}
            />
            {errors.email?.message && (
              <p className="text-red-600 mt-1">{t(errors.email.message)}</p>
            )}
          </div>
          {authError && <p className="text-red-600 text-sm">{authError}</p>}
          <Button type="submit" disabled={isSubmitting} className="w-full">
            {isSubmitting ? t('login.sending') : t('login.sendMagicLink')}
          </Button>
        </form>
      </div>
    </div>
  )
}
