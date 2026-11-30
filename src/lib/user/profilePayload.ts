import * as yup from 'yup'

export interface UserProfileInput {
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

const ALLOWED_PROFILE_FIELDS = [
  'firstName',
  'lastName',
  'firstNameKana',
  'lastNameKana',
  'phone',
  'gender',
  'birthYear',
  'birthMonth',
  'birthDay',
  'zip',
  'pref',
  'city',
  'street',
] as const satisfies readonly (keyof UserProfileInput)[]

const userProfileSchema: yup.ObjectSchema<UserProfileInput> = yup.object({
  firstName: yup.string().trim().required('firstName is required'),
  lastName: yup.string().trim().required('lastName is required'),
  firstNameKana: yup
    .string()
    .trim()
    .required('firstNameKana is required')
    .matches(/^[\u30A0-\u30FFー]*$/, 'firstNameKana must be katakana'),
  lastNameKana: yup
    .string()
    .trim()
    .required('lastNameKana is required')
    .matches(/^[\u30A0-\u30FFー]*$/, 'lastNameKana must be katakana'),
  phone: yup
    .string()
    .trim()
    .required('phone is required')
    .min(10, 'phone is invalid'),
  gender: yup
    .mixed<'male' | 'female' | 'other' | 'none'>()
    .oneOf(['male', 'female', 'other', 'none'])
    .required('gender is required'),
  birthYear: yup
    .number()
    .typeError('birthYear must be a number')
    .integer('birthYear must be an integer')
    .required('birthYear is required')
    .min(1900, 'birthYear is invalid'),
  birthMonth: yup
    .number()
    .typeError('birthMonth must be a number')
    .integer('birthMonth must be an integer')
    .required('birthMonth is required')
    .min(1, 'birthMonth must be between 1 and 12')
    .max(12, 'birthMonth must be between 1 and 12'),
  birthDay: yup
    .number()
    .typeError('birthDay must be a number')
    .integer('birthDay must be an integer')
    .required('birthDay is required')
    .min(1, 'birthDay must be between 1 and 31')
    .max(31, 'birthDay must be between 1 and 31'),
  zip: yup
    .string()
    .trim()
    .required('zip is required')
    .matches(/^\d{7}$/, 'zip must be 7 digits'),
  pref: yup.string().trim().required('pref is required').max(50),
  city: yup.string().trim().required('city is required').max(100),
  street: yup.string().trim().required('street is required').max(100),
})

export class ProfileValidationError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ProfileValidationError'
  }
}

function pickAllowedFields(body: unknown): Record<string, unknown> {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    throw new ProfileValidationError('Request body must be a JSON object')
  }

  const record = body as Record<string, unknown>
  const picked: Record<string, unknown> = {}

  for (const field of ALLOWED_PROFILE_FIELDS) {
    if (
      Object.prototype.hasOwnProperty.call(record, field) &&
      record[field] !== undefined
    ) {
      picked[field] = record[field]
    }
  }

  return picked
}

/**
 * Validate and extract allowlisted registration fields for POST /api/user/create.
 * Ignores privileged/server-managed fields such as `role`, `id`, and `email`.
 */
export async function parseCreateUserProfilePayload(
  body: unknown
): Promise<UserProfileInput> {
  const picked = pickAllowedFields(body)
  try {
    return await userProfileSchema.validate(picked, {
      abortEarly: false,
      stripUnknown: true,
    })
  } catch (err) {
    if (err instanceof yup.ValidationError) {
      throw new ProfileValidationError(err.errors.join(', '))
    }
    throw err
  }
}

/**
 * Validate and extract allowlisted mutable fields for PATCH /api/user/update-profile.
 * Rejects payloads containing no editable profile fields and ignores privileged fields.
 */
export async function parseUpdateUserProfilePayload(
  body: unknown
): Promise<Partial<UserProfileInput>> {
  const picked = pickAllowedFields(body)
  const keys = Object.keys(picked) as (keyof UserProfileInput)[]

  if (keys.length === 0) {
    throw new ProfileValidationError('No valid profile fields provided')
  }

  try {
    const validated = await userProfileSchema.pick(keys).validate(picked, {
      abortEarly: false,
      stripUnknown: true,
    })
    return validated
  } catch (err) {
    if (err instanceof yup.ValidationError) {
      throw new ProfileValidationError(err.errors.join(', '))
    }
    throw err
  }
}
