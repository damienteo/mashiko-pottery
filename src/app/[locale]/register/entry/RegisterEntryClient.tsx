'use client'

import { useRouter } from 'next/navigation'
import { useLocale, useTranslations } from 'next-intl'
import { useForm } from 'react-hook-form'
import * as yup from 'yup'
import { yupResolver } from '@hookform/resolvers/yup'
import { useMemo, useState } from 'react'

import { useAppDispatch, useAppSelector } from '@/store/hooks'
import {
  clearAuthError,
  selectAuthError,
  signUpWithOtp,
  signUpWithPassword,
} from '@/store/user/authSlice'
import Button from '@/components/ui/Button'

type RegisterMode = 'password' | 'magicLink'

interface FormData {
  email: string
  password?: string
  confirmPassword?: string
}

export default function RegistryEntryClient() {
  const t = useTranslations()
  const locale = useLocale()
  const router = useRouter()
  const dispatch = useAppDispatch()
  const authError = useAppSelector(selectAuthError)
  const [mode, setMode] = useState<RegisterMode>('password')

  const schema: yup.ObjectSchema<FormData> = useMemo(() => {
    return yup.object({
      email: yup
        .string()
        .required('validation.email.required')
        .email('validation.email.invalid'),
      password:
        mode === 'password'
          ? yup
              .string()
              .required('validation.password.required')
              .min(8, 'validation.password.min')
          : yup.string().optional(),
      confirmPassword:
        mode === 'password'
          ? yup
              .string()
              .required('validation.password.confirmRequired')
              .oneOf([yup.ref('password')], 'validation.password.mismatch')
          : yup.string().optional(),
    })
  }, [mode])

  const {
    register,
    handleSubmit,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: yupResolver(schema),
  })

  const switchMode = (nextMode: RegisterMode) => {
    setMode(nextMode)
    clearErrors()
    dispatch(clearAuthError())
  }

  const onSubmit = async (data: FormData) => {
    const completeProfilePath = `/${locale}/register/complete-profile`

    if (mode === 'password') {
      const result = await dispatch(
        signUpWithPassword({
          email: data.email,
          password: data.password ?? '',
          callback: completeProfilePath,
        })
      )
      if (signUpWithPassword.fulfilled.match(result)) {
        if (result.payload.hasSession) {
          router.push(completeProfilePath)
          router.refresh()
        } else {
          router.push(`/${locale}/register/email-sent`)
        }
      }
      return
    }

    const result = await dispatch(
      signUpWithOtp({ email: data.email, callback: completeProfilePath })
    )
    if (signUpWithOtp.fulfilled.match(result)) {
      router.push(`/${locale}/register/email-sent`)
    }
  }

  return (
    <div className="px-4 py-10 sm:py-16">
      <div className="max-w-md mx-auto p-6 sm:p-8 border border-stone-200 dark:border-stone-800 rounded-lg shadow-sm bg-white dark:bg-[#201d1a]">
        <p className="text-xs font-semibold uppercase tracking-widest text-stone-500 dark:text-stone-400 mb-2">
          {t('common.site.title')}
        </p>
        <h1 className="text-2xl font-serif font-semibold text-stone-900 dark:text-stone-100 mb-6">
          {t('register.title')}
        </h1>

        <div
          role="tablist"
          aria-label={t('register.title')}
          className="grid grid-cols-2 gap-1 rounded-md bg-stone-100 dark:bg-[#161412] p-1 mb-6"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'password'}
            onClick={() => switchMode('password')}
            className={`rounded px-3 py-2 text-sm font-medium transition-colors cursor-pointer ${
              mode === 'password'
                ? 'bg-white dark:bg-[#2a2622] text-stone-900 dark:text-stone-100 shadow-sm'
                : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
            }`}
          >
            {t('register.entry.passwordTab')}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'magicLink'}
            onClick={() => switchMode('magicLink')}
            className={`rounded px-3 py-2 text-sm font-medium transition-colors cursor-pointer ${
              mode === 'magicLink'
                ? 'bg-white dark:bg-[#2a2622] text-stone-900 dark:text-stone-100 shadow-sm'
                : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
            }`}
          >
            {t('register.entry.magicLinkTab')}
          </button>
        </div>

        {authError && (
          <div className="mb-4 text-red-600 dark:text-red-400 text-sm font-medium">
            {t('register.error')} – {authError}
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
            <label
              htmlFor="email"
              className="block mb-1 text-sm font-medium text-stone-800 dark:text-stone-200"
            >
              {t('register.email')}
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              {...register('email')}
              className={`w-full p-2 border rounded bg-white dark:bg-[#161412] text-stone-900 dark:text-stone-100 ${
                errors.email
                  ? 'border-red-600 dark:border-red-500'
                  : 'border-stone-300 dark:border-stone-700'
              }`}
            />
            {errors.email?.message && (
              <p className="text-red-600 dark:text-red-400 text-sm mt-1">
                {t('register.' + errors.email.message)}
              </p>
            )}
          </div>

          {mode === 'password' && (
            <>
              <div>
                <label
                  htmlFor="password"
                  className="block mb-1 text-sm font-medium text-stone-800 dark:text-stone-200"
                >
                  {t('register.password')}
                </label>
                <input
                  id="password"
                  type="password"
                  autoComplete="new-password"
                  {...register('password')}
                  className={`w-full p-2 border rounded bg-white dark:bg-[#161412] text-stone-900 dark:text-stone-100 ${
                    errors.password
                      ? 'border-red-600 dark:border-red-500'
                      : 'border-stone-300 dark:border-stone-700'
                  }`}
                />
                {errors.password?.message && (
                  <p className="text-red-600 dark:text-red-400 text-sm mt-1">
                    {t('register.' + errors.password.message)}
                  </p>
                )}
              </div>
              <div>
                <label
                  htmlFor="confirmPassword"
                  className="block mb-1 text-sm font-medium text-stone-800 dark:text-stone-200"
                >
                  {t('register.confirmPassword')}
                </label>
                <input
                  id="confirmPassword"
                  type="password"
                  autoComplete="new-password"
                  {...register('confirmPassword')}
                  className={`w-full p-2 border rounded bg-white dark:bg-[#161412] text-stone-900 dark:text-stone-100 ${
                    errors.confirmPassword
                      ? 'border-red-600 dark:border-red-500'
                      : 'border-stone-300 dark:border-stone-700'
                  }`}
                />
                {errors.confirmPassword?.message && (
                  <p className="text-red-600 dark:text-red-400 text-sm mt-1">
                    {t('register.' + errors.confirmPassword.message)}
                  </p>
                )}
              </div>
            </>
          )}

          <Button type="submit" disabled={isSubmitting} className="w-full">
            {isSubmitting ? t('common.loading') : t('register.title')}
          </Button>
          <Button
            type="button"
            disabled={isSubmitting}
            className="w-full"
            variant="secondary"
            onClick={() => router.push(`/${locale}/login`)}
          >
            {t('register.loginInstead')}
          </Button>
        </form>
      </div>
    </div>
  )
}
