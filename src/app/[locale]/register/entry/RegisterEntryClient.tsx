'use client'

import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { useForm } from 'react-hook-form'
import * as yup from 'yup'
import { yupResolver } from '@hookform/resolvers/yup'

import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { signUpWithOtp, selectAuthError } from '@/store/user/authSlice'
import Button from '@/components/ui/Button'

interface FormData {
  email: string
}

const schema: yup.ObjectSchema<FormData> = yup.object({
  email: yup
    .string()
    .required('validation.email.required')
    .email('validation.email.invalid'),
})

export default function RegistryEntryClient() {
  const t = useTranslations()
  const router = useRouter()
  const dispatch = useAppDispatch()
  const authError = useAppSelector(selectAuthError)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: yupResolver(schema),
  })

  const onSubmit = async (data: FormData) => {
    const result = await dispatch(signUpWithOtp(data.email))
    if (signUpWithOtp.fulfilled.match(result)) {
      router.push('/register/email-sent')
    }
  }

  return (
    <div className="px-4 py-10 sm:py-16">
      <div className="max-w-md mx-auto p-6 sm:p-8 border border-stone-200 rounded-lg shadow-sm bg-white">
        <p className="text-xs font-semibold uppercase tracking-widest text-stone-500 mb-2">
          {t('common.site.title')}
        </p>
        <h1 className="text-2xl font-serif font-semibold text-stone-900 mb-6">
          {t('register.title')}
        </h1>
        {authError && (
          <div className="mb-4 text-red-600 text-sm font-medium">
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
            <label htmlFor="email" className="block mb-1">
              {t('register.email')}
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              {...register('email')}
              className={`w-full p-2 border rounded ${errors.email ? 'border-red-600' : ''}`}
            />
            {errors.email?.message && (
              <p className="text-red-600 mt-1">
                {t('register.' + errors.email.message)}
              </p>
            )}
          </div>
          <Button type="submit" disabled={isSubmitting} className="w-full">
            {isSubmitting ? t('common.loading') : t('register.title')}
          </Button>
          <Button
            type="button"
            disabled={isSubmitting}
            className="w-full"
            variant="secondary"
            onClick={() => router.push('/login')}
          >
            {t('register.loginInstead')}
          </Button>
        </form>
      </div>
    </div>
  )
}
