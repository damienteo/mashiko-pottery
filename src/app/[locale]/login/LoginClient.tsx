'use client'

import { useLocale, useTranslations } from 'next-intl'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import * as yup from 'yup'
import { yupResolver } from '@hookform/resolvers/yup'
import { useMemo, useState } from 'react'

import Button, { buttonStyles } from '@/components/ui/Button'
import IntentLink from '@/components/ui/IntentLink'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import {
  clearAuthError,
  requestPasswordReset,
  selectAuthError,
  selectCurrentUser,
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
  const tRegister = useTranslations('register')
  const tProducts = useTranslations('products')
  const tProfile = useTranslations('profile')
  const locale = useLocale()
  const router = useRouter()
  const dispatch = useAppDispatch()
  const authError = useAppSelector(selectAuthError)
  const currentUser = useAppSelector(selectCurrentUser)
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

  if (currentUser) {
    return (
      <div className="px-4 py-8 sm:py-12">
        <div className="max-w-md mx-auto p-6 sm:p-8 border border-stone-200 dark:border-stone-800 rounded-lg bg-white dark:bg-[#201d1a] space-y-4 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9A4D2A] dark:text-[#d47b52]">
            {t('site.title')}
          </p>
          <h1 className="text-2xl font-serif font-semibold text-stone-900 dark:text-stone-100">
            {currentUser.email}
          </h1>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <IntentLink
              href={`/${locale}/products`}
              className={buttonStyles({ variant: 'primary' })}
            >
              {tProducts('title')}
            </IntentLink>
            <IntentLink
              href={`/${locale}/profile`}
              className={buttonStyles({ variant: 'secondary' })}
            >
              {tProfile('link')}
            </IntentLink>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="px-4 py-8 sm:py-12">
      <div className="max-w-md mx-auto p-6 sm:p-8 border border-stone-200 dark:border-stone-800 rounded-lg shadow-xs bg-white dark:bg-[#201d1a]">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9A4D2A] dark:text-[#d47b52] mb-2">
          {t('site.title')}
        </p>
        <h1 className="text-2xl font-serif font-semibold text-stone-900 dark:text-stone-100 mb-6">
          {t('login.title')}
        </h1>

        {mode !== 'forgotPassword' && (
          <div
            role="tablist"
            aria-label={t('login.title')}
            className="grid grid-cols-2 gap-1 rounded-md bg-stone-100 dark:bg-[#161412] p-1 mb-6"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'password'}
              onClick={() => switchMode('password')}
              className={`min-h-10 rounded px-3 py-2 text-sm font-medium transition-colors cursor-pointer ${
                mode === 'password'
                  ? 'bg-white dark:bg-[#2a2622] text-stone-900 dark:text-stone-100 shadow-sm'
                  : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
              }`}
            >
              {t('login.passwordTab')}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'magicLink'}
              onClick={() => switchMode('magicLink')}
              className={`min-h-10 rounded px-3 py-2 text-sm font-medium transition-colors cursor-pointer ${
                mode === 'magicLink'
                  ? 'bg-white dark:bg-[#2a2622] text-stone-900 dark:text-stone-100 shadow-sm'
                  : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
              }`}
            >
              {t('login.magicLinkTab')}
            </button>
          </div>
        )}

        {authCallbackError && !emailSent && !resetSent && (
          <div
            role="alert"
            className="mb-4 rounded-md border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/50 p-3 text-sm text-red-800 dark:text-red-200"
          >
            {t('login.authCallbackError')}
          </div>
        )}

        {emailSent && (
          <div className="mb-4 rounded-md border border-green-200 dark:border-green-800 bg-green-50 dark:bg-green-950/40 p-3 text-sm text-green-900 dark:text-green-200 text-center">
            <p>
              {t('login.magicLinkSent')} {t('login.checkYourInbox')}
            </p>
          </div>
        )}

        {resetSent && (
          <div className="mb-4 rounded-md border border-green-200 dark:border-green-800 bg-green-50 dark:bg-green-950/40 p-3 text-sm text-green-900 dark:text-green-200 text-center">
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
              className="block mb-1 text-sm font-medium text-stone-800 dark:text-stone-200"
            >
              {t('login.email')}
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              {...register('email')}
              className={`w-full h-10 px-3 border rounded-md bg-white dark:bg-[#161412] text-sm text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-stone-900 dark:focus:ring-stone-300 ${
                errors.email
                  ? 'border-red-600 dark:border-red-500'
                  : 'border-stone-300 dark:border-stone-700'
              }`}
            />
            {errors.email?.message && (
              <p className="text-red-600 dark:text-red-400 text-sm mt-1">
                {t(errors.email.message)}
              </p>
            )}
          </div>

          {mode === 'password' && (
            <div>
              <div className="flex items-center justify-between mb-1">
                <label
                  htmlFor="password"
                  className="block text-sm font-medium text-stone-800 dark:text-stone-200"
                >
                  {t('login.password')}
                </label>
                <button
                  type="button"
                  onClick={() => switchMode('forgotPassword')}
                  className="text-xs text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200 hover:underline cursor-pointer"
                >
                  {t('login.forgotPassword')}
                </button>
              </div>
              <input
                id="password"
                type="password"
                autoComplete="current-password"
                {...register('password')}
                className={`w-full h-10 px-3 border rounded-md bg-white dark:bg-[#161412] text-sm text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-stone-900 dark:focus:ring-stone-300 ${
                  errors.password
                    ? 'border-red-600 dark:border-red-500'
                    : 'border-stone-300 dark:border-stone-700'
                }`}
              />
              {errors.password?.message && (
                <p className="text-red-600 dark:text-red-400 text-sm mt-1">
                  {t(errors.password.message)}
                </p>
              )}
            </div>
          )}

          {authError && (
            <p className="text-red-600 dark:text-red-400 text-sm">
              {authError}
            </p>
          )}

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
        <div className="mt-6 pt-5 border-t border-stone-200 dark:border-stone-800 text-center text-sm">
          <IntentLink
            href={`/${locale}/register/entry`}
            className="font-medium text-[#9A4D2A] dark:text-[#d47b52] hover:underline"
          >
            {tRegister('title')} →
          </IntentLink>
        </div>
      </div>
    </div>
  )
}
