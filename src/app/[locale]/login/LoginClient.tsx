'use client'

import { useLocale, useTranslations } from 'next-intl'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import * as yup from 'yup'
import { yupResolver } from '@hookform/resolvers/yup'
import { useMemo, useState } from 'react'

import Button from '@/components/ui/Button'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import {
  clearAuthError,
  requestPasswordReset,
  selectAuthError,
  signInWithPasswordOrOtp,
} from '@/store/user/authSlice'

type LoginMode = 'password' | 'magicLink' | 'forgotPassword'

interface Props {
  callback: string
  authCallbackError?: boolean
}

interface FormData {
  email: string
  password?: string
}

export default function LoginClient({
  callback,
  authCallbackError = false,
}: Props) {
  const t = useTranslations('common')
  const locale = useLocale()
  const router = useRouter()
  const dispatch = useAppDispatch()
  const authError = useAppSelector(selectAuthError)
  const [mode, setMode] = useState<LoginMode>('password')
  const [emailSent, setEmailSent] = useState(false)
  const [resetSent, setResetSent] = useState(false)

  const schema = useMemo(() => {
    return yup.object({
      email: yup
        .string()
        .required('validation.email.required')
        .email('validation.email.invalid'),
      password:
        mode === 'password'
          ? yup.string().required('validation.password.required')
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

  const switchMode = (nextMode: LoginMode) => {
    setMode(nextMode)
    setEmailSent(false)
    setResetSent(false)
    clearErrors()
    dispatch(clearAuthError())
  }

  const onSubmit = async (data: FormData) => {
    setEmailSent(false)
    setResetSent(false)

    if (mode === 'forgotPassword') {
      const result = await dispatch(
        requestPasswordReset({ email: data.email, locale })
      )
      if (requestPasswordReset.fulfilled.match(result)) {
        setResetSent(true)
      }
      return
    }

    if (mode === 'password') {
      const result = await dispatch(
        signInWithPasswordOrOtp({
          email: data.email,
          password: data.password,
          callback,
        })
      )
      if (
        signInWithPasswordOrOtp.fulfilled.match(result) &&
        result.payload !== null
      ) {
        router.push(callback)
        router.refresh()
      }
      return
    }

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

        {mode !== 'forgotPassword' && (
          <div
            role="tablist"
            aria-label={t('login.title')}
            className="grid grid-cols-2 gap-1 rounded-md bg-stone-100 p-1 mb-6"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'password'}
              onClick={() => switchMode('password')}
              className={`rounded px-3 py-2 text-sm font-medium transition-colors cursor-pointer ${
                mode === 'password'
                  ? 'bg-white text-stone-900 shadow-sm'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              {t('login.passwordTab')}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'magicLink'}
              onClick={() => switchMode('magicLink')}
              className={`rounded px-3 py-2 text-sm font-medium transition-colors cursor-pointer ${
                mode === 'magicLink'
                  ? 'bg-white text-stone-900 shadow-sm'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              {t('login.magicLinkTab')}
            </button>
          </div>
        )}

        {authCallbackError && !emailSent && !resetSent && (
          <div
            role="alert"
            className="mb-4 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800"
          >
            {t('login.authCallbackError')}
          </div>
        )}

        {emailSent && (
          <div className="mb-4 rounded-md border border-green-200 bg-green-50 p-3 text-sm text-green-900 text-center">
            <p>
              {t('login.magicLinkSent')} {t('login.checkYourInbox')}
            </p>
          </div>
        )}

        {resetSent && (
          <div className="mb-4 rounded-md border border-green-200 bg-green-50 p-3 text-sm text-green-900 text-center">
            <p>{t('login.resetLinkSent')}</p>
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
              className="block mb-1 text-sm font-medium text-stone-800"
            >
              {t('login.email')}
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              {...register('email')}
              className={`w-full p-2 border rounded ${
                errors.email ? 'border-red-600' : 'border-stone-300'
              }`}
            />
            {errors.email?.message && (
              <p className="text-red-600 text-sm mt-1">
                {t(errors.email.message)}
              </p>
            )}
          </div>

          {mode === 'password' && (
            <div>
              <div className="flex items-center justify-between mb-1">
                <label
                  htmlFor="password"
                  className="block text-sm font-medium text-stone-800"
                >
                  {t('login.password')}
                </label>
                <button
                  type="button"
                  onClick={() => switchMode('forgotPassword')}
                  className="text-xs text-stone-600 hover:text-stone-900 hover:underline cursor-pointer"
                >
                  {t('login.forgotPassword')}
                </button>
              </div>
              <input
                id="password"
                type="password"
                autoComplete="current-password"
                {...register('password')}
                className={`w-full p-2 border rounded ${
                  errors.password ? 'border-red-600' : 'border-stone-300'
                }`}
              />
              {errors.password?.message && (
                <p className="text-red-600 text-sm mt-1">
                  {t(errors.password.message)}
                </p>
              )}
            </div>
          )}

          {authError && <p className="text-red-600 text-sm">{authError}</p>}

          <Button type="submit" disabled={isSubmitting} className="w-full">
            {mode === 'forgotPassword'
              ? isSubmitting
                ? t('login.sending')
                : t('login.sendResetLink')
              : mode === 'password'
                ? isSubmitting
                  ? t('login.loading')
                  : t('login.submit')
                : isSubmitting
                  ? t('login.sending')
                  : t('login.sendMagicLink')}
          </Button>

          {mode === 'forgotPassword' && (
            <Button
              type="button"
              variant="secondary"
              className="w-full"
              onClick={() => switchMode('password')}
            >
              {t('login.backToLogin')}
            </Button>
          )}
        </form>
      </div>
    </div>
  )
}
