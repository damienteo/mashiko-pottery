import {
  parseCreateUserProfilePayload,
  parseUpdateUserProfilePayload,
  ProfileValidationError,
} from '@/lib/user/profilePayload'

const validProfile = {
  firstName: 'Taro',
  lastName: 'Yamada',
  firstNameKana: 'タロウ',
  lastNameKana: 'ヤマダ',
  phone: '09012345678',
  gender: 'male' as const,
  birthYear: 1990,
  birthMonth: 5,
  birthDay: 12,
  zip: '3214217',
  pref: 'Tochigi',
  city: 'Mashiko',
  street: '123 Kiln Road',
}

describe('profilePayload', () => {
  it('strips privileged and unknown fields on profile creation', async () => {
    const result = await parseCreateUserProfilePayload({
      ...validProfile,
      id: '00000000-0000-0000-0000-000000000000',
      email: 'attacker@example.com',
      role: 'ADMIN',
      isActive: false,
      emailVerified: true,
    })

    expect(result).toEqual(validProfile)
    expect('role' in result).toBe(false)
    expect('id' in result).toBe(false)
    expect('email' in result).toBe(false)
  })

  it('rejects missing required fields on profile creation', async () => {
    await expect(
      parseCreateUserProfilePayload({
        firstName: 'Taro',
      })
    ).rejects.toThrow(ProfileValidationError)
  })

  it('strips privileged fields on profile update while preserving edited fields', async () => {
    const result = await parseUpdateUserProfilePayload({
      city: 'Utsunomiya',
      role: 'ADMIN',
      emailVerified: true,
    })

    expect(result).toEqual({ city: 'Utsunomiya' })
    expect('role' in result).toBe(false)
  })

  it('rejects updates containing only privileged or unknown fields', async () => {
    await expect(
      parseUpdateUserProfilePayload({
        role: 'ADMIN',
        id: 'spoofed',
      })
    ).rejects.toThrow(ProfileValidationError)
  })

  it('rejects invalid field formats on update', async () => {
    await expect(
      parseUpdateUserProfilePayload({
        zip: 'abc',
      })
    ).rejects.toThrow(ProfileValidationError)
  })
})
