'use client'

import { useEffect, useState } from 'react'
import { useTranslations, useLocale } from 'next-intl'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import {
  selectAdminPotters,
  selectAdminPotterLoading,
  selectAdminPotterError,
  updateAdminPotter,
} from '@/store/admin/potterSlice'
import { fetchPottersList } from '@/store/thunks/fetchPottersList'
import { localizedText } from '@/lib/catalog/serialize'
// import { useToast } from "@/components/ui/Toast";
import Button from '@/components/ui/Button'
import Image from 'next/image'
import Link from 'next/link'
import { useForm, SubmitHandler } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'

const potterSchema = yup.object({
  name: yup.string().required('Name is required'),
  bio: yup.string().required('Bio is required'),
  style: yup.string().required('Style is required'),
})
type PotterFormValues = yup.InferType<typeof potterSchema>

export default function PottersClient() {
  const t = useTranslations('admin.pages.potters')
  const locale = useLocale()
  const dispatch = useAppDispatch()
  const potters = useAppSelector(selectAdminPotters)
  const isLoading = useAppSelector(selectAdminPotterLoading)
  const error = useAppSelector(selectAdminPotterError)
  // const { success } = useToast();

  const [editingId, setEditingId] = useState<number | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isValid },
    reset,
  } = useForm<PotterFormValues>({
    mode: 'onChange',
    resolver: yupResolver(potterSchema),
  })

  const onSubmit: SubmitHandler<PotterFormValues> = async (data) => {
    if (editingId == null) return
    const existing = potters.find((p) => p.id === editingId)
    await dispatch(
      updateAdminPotter({
        id: editingId,
        name: {
          en: existing?.name?.en ?? '',
          ja: existing?.name?.ja ?? '',
          zh: existing?.name?.zh ?? '',
          [locale]: data.name,
        },
        bio: {
          en: existing?.bio?.en ?? '',
          ja: existing?.bio?.ja ?? '',
          zh: existing?.bio?.zh ?? '',
          [locale]: data.bio,
        },
        style: {
          ...(existing?.style && typeof existing.style === 'object'
            ? existing.style
            : { en: '', ja: '', zh: '' }),
          [locale]: data.style,
        },
      })
    )
    setEditingId(null)
  }

  const [hasFetched, setHasFetched] = useState(false)

  useEffect(() => {
    if (!hasFetched && !isLoading && potters.length === 0) {
      dispatch(fetchPottersList({}))
      setHasFetched(true)
    }
  }, [dispatch, isLoading, potters.length, hasFetched])

  if (isLoading) {
    return (
      <div className="p-8 flex justify-center">
        <p>{t('loading')}</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="p-8 text-center text-red-600">
        <p>{t('error')}</p>
        <Button
          onClick={() => {
            void dispatch(fetchPottersList({}))
          }}
          className="mt-4"
        >
          {t('retry')}
        </Button>
      </div>
    )
  }

  return (
    <div className="p-5 sm:p-8 space-y-6 max-w-7xl mx-auto rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#201d1a] shadow-xs">
      <h1 className="text-2xl font-serif font-semibold text-stone-900 dark:text-stone-100 flex items-center gap-2.5">
        <span>{t('title')}</span>
        <span className="inline-block px-2.5 py-0.5 text-xs font-medium rounded-full bg-amber-100/80 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800/60 text-amber-900 dark:text-amber-300">
          Admin
        </span>
      </h1>
      <div className="overflow-x-auto rounded-lg border border-stone-200 dark:border-stone-800">
        <table className="min-w-full divide-y divide-stone-200 dark:divide-stone-800">
          <thead className="bg-stone-50 dark:bg-[#1a1714]">
            <tr>
              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-stone-400 uppercase">
                {t('image')}
              </th>
              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-stone-400 uppercase">
                {t('name')}
              </th>
              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-stone-400 uppercase">
                {t('bio')}
              </th>
              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-stone-400 uppercase">
                {t('style')}
              </th>
              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-stone-400 uppercase">
                {t('active')}
              </th>
              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-stone-400 uppercase">
                {t('id')}
              </th>
              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-stone-400 uppercase">
                {t('actions')}
              </th>
            </tr>
          </thead>
          <tbody className="bg-white dark:bg-[#1f1c19] divide-y divide-gray-200 dark:divide-stone-800">
            {potters.map((p) => {
              const name =
                p.name[locale as keyof typeof p.name] || String(p.name)
              const desc = p.bio ? p.bio[locale as keyof typeof p.bio] : ''
              const styleText = localizedText(p.style, locale)

              return (
                <tr key={p.id}>
                  <td className="px-4 py-2 whitespace-nowrap">
                    <div className="w-12 h-12 relative">
                      {p.imageUrl ? (
                        <Image
                          src={p.imageUrl}
                          alt={name}
                          fill
                          className="object-cover rounded"
                        />
                      ) : (
                        <div className="w-12 h-12 bg-gray-200 dark:bg-stone-800 rounded" />
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-2 whitespace-nowrap">
                    {editingId === p.id ? (
                      <input
                        {...register('name')}
                        className="w-full border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#161412] text-stone-900 dark:text-stone-100 p-1 rounded text-sm"
                      />
                    ) : (
                      name
                    )}
                    {errors.name && editingId === p.id && (
                      <span className="text-red-600 dark:text-red-400 text-xs">
                        {errors.name.message}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-600 dark:text-stone-400 line-clamp-2">
                    {editingId === p.id ? (
                      <textarea
                        {...register('bio')}
                        rows={2}
                        className="w-full border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#161412] text-stone-900 dark:text-stone-100 p-1 rounded text-sm"
                      />
                    ) : (
                      desc
                    )}
                    {errors.bio && editingId === p.id && (
                      <span className="text-red-600 dark:text-red-400 text-xs">
                        {errors.bio.message}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-2 whitespace-nowrap">
                    {editingId === p.id ? (
                      <input
                        {...register('style')}
                        className="w-full border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#161412] text-stone-900 dark:text-stone-100 p-1 rounded text-sm"
                      />
                    ) : (
                      styleText || '-'
                    )}
                    {errors.style && editingId === p.id && (
                      <span className="text-red-600 text-xs">
                        {errors.style.message}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-2 whitespace-nowrap">
                    {p.active ? t('active') : '-'}
                  </td>
                  <td className="px-4 py-2 whitespace-nowrap">{p.id}</td>
                  <td className="px-4 py-2 whitespace-nowrap text-sm font-medium space-x-2 flex items-center">
                    {editingId === p.id ? (
                      <>
                        <Button
                          onClick={() => {
                            void handleSubmit(onSubmit)()
                          }}
                          variant="primary"
                          disabled={!isValid}
                        >
                          {t('confirm')}
                        </Button>
                        <Button
                          variant="secondary"
                          onClick={() => {
                            reset()
                            setEditingId(null)
                          }}
                        >
                          {t('cancel')}
                        </Button>
                      </>
                    ) : (
                      <>
                        <Button
                          variant="secondary"
                          onClick={() => {
                            reset({
                              name,
                              bio: desc,
                              style: styleText,
                            })
                            setEditingId(p.id)
                          }}
                        >
                          {t('edit')}
                        </Button>
                        <Button
                          variant="secondary"
                          onClick={() => {
                            /* TODO: delete */
                          }}
                        >
                          {t('delete')}
                        </Button>
                        <Link
                          href={`/${locale}/admin/potters/${p.id}`}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <Button variant="secondary">{t('details')}</Button>
                        </Link>
                      </>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      {/* end table */}
    </div>
  )
}
