'use client'

import { useTranslations } from 'next-intl'

import { useAppDispatch, useAppSelector } from '@/store/hooks'
import {
  createAdminPotter,
  selectAdminPotterLoading,
  selectAdminPotterError,
} from '@/store/admin/potterSlice'

import { useToast } from '@/components/ui/Toast'
import PotterForm from '@/components/forms/PotterForm'
import type { PotterFormValues } from '@/components/forms/PotterForm'

export default function PotterCreateClient() {
  const t = useTranslations()
  const dispatch = useAppDispatch()
  const { success, error: toastError } = useToast()

  const isLoading = useAppSelector(selectAdminPotterLoading)
  const error = useAppSelector(selectAdminPotterError)

  const onSubmit = async (data: PotterFormValues) => {
    const resultAction = await dispatch(createAdminPotter(data))
    if (createAdminPotter.fulfilled.match(resultAction)) {
      success(t('potter.create.success'))
    } else {
      toastError(t('potter.create.error'))
    }
  }

  const initialValues: PotterFormValues = {
    userId: '',
    name: { en: '', ja: '', zh: '' },
    bio: { en: '', ja: '', zh: '' },
    style: { en: '', ja: '', zh: '' },
    imageUrl: '',
    photos: [],
    active: true,
    isDraft: false,
  }

  return (
    <div className="p-5 sm:p-8 max-w-3xl mx-auto space-y-6 rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#201d1a] shadow-xs">
      <h1 className="text-2xl font-serif font-semibold text-stone-900 dark:text-stone-100 flex items-center gap-2.5 mb-4">
        <span>{t('potter.create.title')}</span>
        <span className="inline-block px-2.5 py-0.5 text-xs font-medium rounded-full bg-amber-100/80 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800/60 text-amber-900 dark:text-amber-300">
          Admin
        </span>
      </h1>
      <PotterForm
        initialValues={initialValues}
        onSubmit={onSubmit}
        submitText={t('potter.create.submit')}
        isLoading={isLoading}
        errorsFromServer={error}
        showUserIdInput
        requireUserId
      />
    </div>
  )
}
