'use client'

import { useForm } from 'react-hook-form'
import { useEffect } from 'react'
import { useTranslations } from 'next-intl'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'

import { useAppSelector } from '@/store/hooks'
import { fetchUserProfile, selectUserProfile } from '@/store/user/userSlice'
import { useAppDispatch } from '@/store/hooks'

import Button from '@/components/ui/Button'

export interface FormData {
  firstName: string
  lastName: string
  firstNameKana: string
  lastNameKana: string
  phone: string
  gender: 'male' | 'female' | 'other' | 'none'
  birthYear: number
  birthMonth: number
  birthDay: number
  zip: string
  pref: string
  city: string
  street: string
}

interface Props {
  onSubmit: (data: FormData) => unknown
  submitLabel?: string
}

const schema: yup.ObjectSchema<FormData> = yup.object({
  firstName: yup.string().required('validation.firstName.required'),
  lastName: yup.string().required('validation.lastName.required'),
  firstNameKana: yup
    .string()
    .required('validation.firstNameKana.required')
    .matches(/^[\u30A0-\u30FFー]*$/, 'validation.firstNameKana.katakana'),
  lastNameKana: yup
    .string()
    .required('validation.lastNameKana.required')
    .matches(/^[\u30A0-\u30FFー]*$/, 'validation.lastNameKana.katakana'),
  phone: yup
    .string()
    .required('validation.phone.required')
    .min(10, 'validation.phone.invalid'),
  gender: yup
    .mixed<'male' | 'female' | 'other' | 'none'>()
    .oneOf(['male', 'female', 'other', 'none'])
    .required('validation.gender.required'),
  birthYear: yup
    .number()
    .typeError('validation.birthYear.number')
    .required('validation.birthYear.required')
    .min(1900, 'validation.birthYear.invalid'),
  birthMonth: yup
    .number()
    .typeError('validation.birthMonth.number')
    .required('validation.birthMonth.required')
    .min(1, 'validation.birthMonth.range')
    .max(12, 'validation.birthMonth.range'),
  birthDay: yup
    .number()
    .typeError('validation.birthDay.number')
    .required('validation.birthDay.required')
    .min(1, 'validation.birthDay.range')
    .max(31, 'validation.birthDay.range'),
  zip: yup
    .string()
    .required('validation.zip.required')
    .matches(/^\d{7}$/, 'validation.zip.invalid'),
  pref: yup
    .string()
    .required('validation.pref.required')
    .max(50, 'validation.pref.tooLong'),
  city: yup
    .string()
    .required('validation.city.required')
    .max(100, 'validation.city.tooLong'),
  street: yup
    .string()
    .required('validation.street.required')
    .max(100, 'validation.street.tooLong'),
})

const UserProfileForm = ({ onSubmit, submitLabel }: Props) => {
  const t = useTranslations()

  const dispatch = useAppDispatch()
  const userProfile = useAppSelector(selectUserProfile)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: yupResolver(schema),
  })

  useEffect(() => {
    dispatch(fetchUserProfile())
  }, [dispatch])

  useEffect(() => {
    if (userProfile) {
      reset({
        firstName: userProfile.firstName,
        lastName: userProfile.lastName,
        firstNameKana: userProfile.firstNameKana,
        lastNameKana: userProfile.lastNameKana,
        phone: userProfile.phone,
        gender: userProfile.gender,
        birthYear: userProfile.birthYear,
        birthMonth: userProfile.birthMonth,
        birthDay: userProfile.birthDay,
        zip: userProfile.zip,
        pref: userProfile.pref,
        city: userProfile.city,
        street: userProfile.street,
      })
    }
  }, [userProfile, reset])

  const fieldClass = (hasError: boolean) =>
    `w-full p-2 border rounded bg-white dark:bg-[#161412] text-stone-900 dark:text-stone-100 placeholder:text-stone-400 dark:placeholder:text-stone-500 ${hasError ? 'border-red-600 dark:border-red-500' : 'border-stone-300 dark:border-stone-700'}`

  return (
    <form
      onSubmit={(e) => {
        void handleSubmit(onSubmit)(e)
      }}
      className="space-y-4"
      autoComplete="on"
    >
      <div>
        <label htmlFor="firstName" className="block mb-1">
          {t('register.firstName')}
        </label>
        <input
          id="firstName"
          type="text"
          {...register('firstName')}
          placeholder={t('register.firstNamePlaceholder')}
          className={fieldClass(Boolean(errors.firstName))}
        />
        {errors.firstName?.message && (
          <p className="text-red-600 dark:text-red-400 mt-1">
            {t('register.' + errors.firstName.message)}
          </p>
        )}
      </div>
      <div>
        <label htmlFor="lastName" className="block mb-1">
          {t('register.lastName')}
        </label>
        <input
          id="lastName"
          type="text"
          {...register('lastName')}
          placeholder={t('register.lastNamePlaceholder')}
          className={fieldClass(Boolean(errors.lastName))}
        />
        {errors.lastName?.message && (
          <p className="text-red-600 dark:text-red-400 mt-1">
            {t('register.' + errors.lastName.message)}
          </p>
        )}
      </div>
      <div>
        <label htmlFor="firstNameKana" className="block mb-1">
          {t('register.firstNameKana')}
        </label>
        <input
          id="firstNameKana"
          type="text"
          {...register('firstNameKana')}
          placeholder="カタカナ"
          className={fieldClass(Boolean(errors.firstNameKana))}
        />
        {errors.firstNameKana?.message && (
          <p className="text-red-600 dark:text-red-400 mt-1">
            {t('register.' + errors.firstNameKana.message)}
          </p>
        )}
      </div>
      <div>
        <label htmlFor="lastNameKana" className="block mb-1">
          {t('register.lastNameKana')}
        </label>
        <input
          id="lastNameKana"
          type="text"
          {...register('lastNameKana')}
          placeholder="カタカナ"
          className={fieldClass(Boolean(errors.lastNameKana))}
        />
        {errors.lastNameKana?.message && (
          <p className="text-red-600 dark:text-red-400 mt-1">
            {t('register.' + errors.lastNameKana.message)}
          </p>
        )}
      </div>
      <div>
        <label htmlFor="phone" className="block mb-1">
          {t('register.phone')}
        </label>
        <input
          id="phone"
          type="text"
          {...register('phone')}
          placeholder="09012345678"
          className={fieldClass(Boolean(errors.phone))}
        />
        {errors.phone?.message && (
          <p className="text-red-600 dark:text-red-400 mt-1">
            {t('register.' + errors.phone.message)}
          </p>
        )}
      </div>
      <div>
        <label htmlFor="gender" className="block mb-1">
          {t('register.gender')}
        </label>
        <select
          id="gender"
          {...register('gender')}
          className={fieldClass(Boolean(errors.gender))}
        >
          <option value="none">{t('register.genderNotSelected')}</option>
          <option value="male">{t('register.genderMale')}</option>
          <option value="female">{t('register.genderFemale')}</option>
          <option value="other">{t('register.genderOther')}</option>
        </select>
        {errors.gender?.message && (
          <p className="text-red-600 dark:text-red-400 mt-1">
            {t('register.' + errors.gender.message)}
          </p>
        )}
      </div>
      <div className="flex space-x-2">
        <div className="w-1/3">
          <label htmlFor="birthYear" className="block mb-1">
            {t('register.birthYear')}
          </label>
          <input
            id="birthYear"
            type="number"
            {...register('birthYear')}
            placeholder="1980"
            className={fieldClass(Boolean(errors.birthYear))}
          />
          {errors.birthYear?.message && (
            <p className="text-red-600 dark:text-red-400 mt-1">
              {t('register.' + errors.birthYear.message)}
            </p>
          )}
        </div>
        <div className="w-1/3">
          <label htmlFor="birthMonth" className="block mb-1">
            {t('register.birthMonth')}
          </label>
          <input
            id="birthMonth"
            type="number"
            {...register('birthMonth')}
            placeholder="1"
            className={fieldClass(Boolean(errors.birthMonth))}
          />
          {errors.birthMonth?.message && (
            <p className="text-red-600 dark:text-red-400 mt-1">
              {t('register.' + errors.birthMonth.message)}
            </p>
          )}
        </div>
        <div className="w-1/3">
          <label htmlFor="birthDay" className="block mb-1">
            {t('register.birthDay')}
          </label>
          <input
            id="birthDay"
            type="number"
            {...register('birthDay')}
            placeholder="1"
            className={fieldClass(Boolean(errors.birthDay))}
          />
          {errors.birthDay?.message && (
            <p className="text-red-600 dark:text-red-400 mt-1">
              {t('register.' + errors.birthDay.message)}
            </p>
          )}
        </div>
      </div>
      <div>
        <label htmlFor="zip" className="block mb-1">
          {t('register.zip')}
        </label>
        <input
          id="zip"
          type="text"
          {...register('zip')}
          placeholder="0000000"
          className={fieldClass(Boolean(errors.zip))}
        />
        {errors.zip?.message && (
          <p className="text-red-600 dark:text-red-400 mt-1">
            {t('register.' + errors.zip.message)}
          </p>
        )}
      </div>
      <div>
        <label htmlFor="pref" className="block mb-1">
          {t('register.pref')}
        </label>
        <input
          id="pref"
          type="text"
          {...register('pref')}
          placeholder="選択してください"
          className={fieldClass(Boolean(errors.pref))}
        />
        {errors.pref?.message && (
          <p className="text-red-600 dark:text-red-400 mt-1">
            {t('register.' + errors.pref.message)}
          </p>
        )}
      </div>
      <div>
        <label htmlFor="city" className="block mb-1">
          {t('register.city')}
        </label>
        <input
          id="city"
          type="text"
          {...register('city')}
          placeholder="〇〇市△△町123番地"
          className={fieldClass(Boolean(errors.city))}
        />
        {errors.city?.message && (
          <p className="text-red-600 dark:text-red-400 mt-1">
            {t('register.' + errors.city.message)}
          </p>
        )}
      </div>
      <div>
        <label htmlFor="street" className="block mb-1">
          {t('register.street')}
        </label>
        <input
          id="street"
          type="text"
          {...register('street')}
          placeholder="××マンション123号"
          className={fieldClass(Boolean(errors.street))}
        />
        {errors.street?.message && (
          <p className="text-red-600 dark:text-red-400 mt-1">
            {t('register.' + errors.street.message)}
          </p>
        )}
      </div>
      <Button type="submit" disabled={isSubmitting} className="w-full">
        {isSubmitting
          ? t('register.submitting')
          : submitLabel || t('register.submit')}
      </Button>
    </form>
  )
}

export default UserProfileForm
