'use client'

import { useTranslations } from 'next-intl'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import {
  createAdminProduct,
  selectAdminProductLoading,
  selectAdminProductError,
} from '@/store/admin/productSlice'
import { SubmitHandler } from 'react-hook-form'
import type { UnifiedFormValues } from '@/components/forms/ProductForm'
import ProductForm from '@/components/forms/ProductForm'
import { useToast } from '@/components/ui/Toast'

export default function ProductCreateClient() {
  const t = useTranslations()
  const dispatch = useAppDispatch()

  const { success, error: toastError } = useToast()
  const isLoading = useAppSelector(selectAdminProductLoading)
  const error = useAppSelector(selectAdminProductError)

  const initialValues: UnifiedFormValues = {
    potterId: 0,
    title: { en: '', ja: '', zh: '' },
    description: { en: '', ja: '', zh: '' },
    price: 0,
    stock: 0,
    weight: 0,
    lengthCm: 0,
    widthCm: 0,
    heightCm: 0,
    leadTimeDays: 0,
    mainImage: '',
    photos: [],
    tags: [],
    category: '',
    isDraft: true,
  }

  const onSubmit: SubmitHandler<UnifiedFormValues> = async (data) => {
    const resultAction = await dispatch(createAdminProduct(data))
    if (createAdminProduct.fulfilled.match(resultAction)) {
      success(t('product.create.success'))
    } else {
      toastError(error || t('product.create.error'))
    }
  }

  return (
    <div className="p-5 sm:p-8 max-w-3xl mx-auto space-y-6 rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#201d1a] shadow-xs">
      <h1 className="text-2xl font-serif font-semibold text-stone-900 dark:text-stone-100 flex items-center gap-2.5 mb-4">
        <span>{t('product.create.headline')}</span>
        <span className="inline-block px-2.5 py-0.5 text-xs font-medium rounded-full bg-amber-100/80 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800/60 text-amber-900 dark:text-amber-300">
          Admin
        </span>
      </h1>
      <ProductForm
        initialValues={initialValues}
        onSubmit={onSubmit}
        submitText={t('product.create.submit')}
        isLoading={isLoading}
        errorsFromServer={error}
      />
    </div>
  )
}
