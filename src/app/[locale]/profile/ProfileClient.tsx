'use client'

import { useTranslations } from 'next-intl'

import { useAppDispatch, useAppSelector } from '@/store/hooks'
import {
  updateUserProfile,
  createUserProfile,
  selectUserProfile,
} from '@/store/user/userSlice'

import { useToast } from '@/components/ui/Toast'
import UserProfileForm, { FormData } from '@/components/forms/UserProfileForm'
import SavedPiecesSection from '@/components/profile/SavedPiecesSection'

export default function ProfileClient() {
  const t = useTranslations()
  const dispatch = useAppDispatch()
  const { success, error: toastError } = useToast()
  const userProfile = useAppSelector(selectUserProfile)

  const onSubmit = async (data: FormData) => {
    try {
      if (!userProfile) {
        const resultAction = await dispatch(createUserProfile(data))

        if (createUserProfile.fulfilled.match(resultAction)) {
          success(t('register.completeProfile.success'))

          // KIV
          // const guestItems = loadCartFromStorage();
          // if (guestItems.length > 0) {
          //   await dispatch(mergeCart(guestItems));
          //   clearCartFromStorage();
          // }
          // await dispatch(fetchCart());
        } else {
          throw new Error(t('profile.create.error'))
        }
        return
      }

      // Compare current profile with form data and collect updated fields
      const updatedFields = Object.entries(data).reduce((acc, [key, value]) => {
        if (key in userProfile) {
          const typedKey = key as keyof FormData
          if (value !== userProfile[typedKey]) {
            acc[typedKey] = value
          }
        }
        return acc
      }, {} as Partial<FormData>)

      if (Object.keys(updatedFields).length === 0) {
        success(t('profile.update.noChanges'))
        return
      }

      const resultAction = await dispatch(updateUserProfile(updatedFields))

      if (updateUserProfile.fulfilled.match(resultAction)) {
        success(t('profile.update.success'))
      } else {
        throw new Error('Profile update failed')
      }
    } catch (err: unknown) {
      if (err instanceof Error) {
        toastError(t('profile.update.error') + ` ${err.message}`)
      } else {
        toastError(t('profile.update.unknownError'))
      }
    }
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
      <div className="max-w-md mx-auto p-6 sm:p-8 border border-stone-200 dark:border-stone-800 rounded-lg bg-white dark:bg-[#201d1a]">
        <h1 className="text-2xl font-serif font-semibold text-stone-900 dark:text-stone-100 mb-6">
          {!!userProfile
            ? t('profile.update.title')
            : t('register.completeProfile.title')}
        </h1>
        <UserProfileForm
          onSubmit={onSubmit}
          submitLabel={
            !!userProfile ? t('profile.update.submit') : t('register.submit')
          }
        />
      </div>
      <SavedPiecesSection />
    </div>
  )
}
