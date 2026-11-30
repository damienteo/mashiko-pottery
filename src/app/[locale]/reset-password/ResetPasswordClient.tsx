'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useLocale, useTranslations } from 'next-intl'
import { useForm } from 'react-hook-form'
import * as yup from 'yup'
import { yupResolver } from '@hookform/resolvers/yup'

import Button from '@/components/ui/Button'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { selectAuthError, updatePassword } from '@/store/user/authSlice'

interface FormData {
  password: string
  confirmPassword: string
}

const schema: yup.ObjectSchema<FormData> = yup.object({
  password: yup
    .string()
    .required('validation.password.required')
    .min(8, 'validation.password.min'),
  confirmPassword: yup
    .string()
    .required('validation.password.required')
    .oneOf([yup.ref('password')], 'validation.password.mismatch'),
})

export default function ResetPasswordClient() {
  const t = useTranslations('common')
  const locale = useLocale()
  const router = useRouter()
  const dispatch = useAppDispatch()
  const authError = useAppSelector(selectAuthError)
  const [updated, setUpdated] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: yupResolver(schema),
  })

  const onSubmit = async (data: FormData) => {
    const result = await dispatch(updatePassword(data.password))
    if (updatePassword.fulfilled.match(result)) {
      setUpdated(true)
      router.push(`/${locale}`)
      router.refresh()
    }
  }

  return (
    <div className="px-4 py-10 sm:py-16">
      <div className="max-w-md mx-auto p-6 sm:p-8 border border-stone-200 dark:border-stone-800 rounded-lg shadow-sm bg-white dark:bg-[#201d1a]">
        <p className="text-xs font-semibold uppercase tracking-widest text-stone-500 dark:text-stone-400 mb-2">
          {t('site.title')}
        </p>
        <h1 className="text-2xl font-serif font-semibold text-stone-900 dark:text-stone-100 mb-6">
          {t('login.resetPasswordTitle')}
        </h1>

        {updated && (
          <div className="mb-4 rounded-md border border-green-200 dark:border-green-800 bg-green-50 dark:bg-green-950/40 p-3 text-sm text-green-900 dark:text-green-200 text-center">
            {t('login.passwordUpdated')}
          </div>
        )}

        <form
          onSubmit={(e) => {
            void handleSubmit(onSubmit)(e)
          }}
          className="space-y-4"
        >
          <div>
            <label
              htmlFor="password"
              className="block mb-1 text-sm font-medium text-stone-800 dark:text-stone-200"
            >
              {t('login.newPassword')}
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
                {t(errors.password.message)}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="confirmPassword"
              className="block mb-1 text-sm font-medium text-stone-800 dark:text-stone-200"
            >
              {t('login.confirmPassword')}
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
                {t(errors.confirmPassword.message)}
              </p>
            )}
          </div>

          {authError && (
            <p className="text-red-600 dark:text-red-400 text-sm">
              {authError}
            </p>
          )}

          <Button type="submit" disabled={isSubmitting} className="w-full">
            {isSubmitting ? t('loading') : t('login.updatePassword')}
          </Button>
        </form>
      </div>
    </div>
  )
}
