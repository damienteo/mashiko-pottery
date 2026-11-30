const mockRedirect = jest.fn((url: string) => {
  throw new Error(`NEXT_REDIRECT:${url}`)
})

jest.mock('next/navigation', () => ({
  redirect: (url: string) => mockRedirect(url),
}))

const mockGetUser = jest.fn()
jest.mock('@/lib/supabase/server', () => ({
  createClient: async () => ({
    auth: {
      getUser: mockGetUser,
    },
  }),
}))

const mockFindUnique = jest.fn()
jest.mock('@/lib/prisma', () => ({
  prisma: {
    user: {
      findUnique: (...args: unknown[]) => mockFindUnique(...args),
    },
  },
}))

import { Role } from '@/generated/prisma/enums'
import { requirePageRole } from '@/lib/auth/requirePageRole'

describe('requirePageRole', () => {
  beforeEach(() => {
    mockRedirect.mockClear()
    mockGetUser.mockReset()
    mockFindUnique.mockReset()
  })

  it('redirects unauthenticated visitors to login with callback', async () => {
    mockGetUser.mockResolvedValue({ data: { user: null }, error: null })

    await expect(
      requirePageRole('ja', Role.ADMIN, '/ja/admin')
    ).rejects.toThrow('NEXT_REDIRECT:/ja/login?callback=%2Fja%2Fadmin')
  })

  it('redirects signed-in users without the required role to locale home', async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: 'user-1' } },
      error: null,
    })
    mockFindUnique.mockResolvedValue({ role: Role.CUSTOMER })

    await expect(
      requirePageRole('en', Role.ADMIN, '/en/admin')
    ).rejects.toThrow('NEXT_REDIRECT:/en')
  })

  it('redirects signed-in users with no DB profile row to locale home', async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: 'user-1' } },
      error: null,
    })
    mockFindUnique.mockResolvedValue(null)

    await expect(
      requirePageRole('ja', Role.SELLER, '/ja/seller')
    ).rejects.toThrow('NEXT_REDIRECT:/ja')
  })

  it('returns the user id when authenticated user holds the required role', async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: 'admin-1' } },
      error: null,
    })
    mockFindUnique.mockResolvedValue({ role: Role.ADMIN })

    await expect(requirePageRole('en', Role.ADMIN, '/en/admin')).resolves.toBe(
      'admin-1'
    )
    expect(mockRedirect).not.toHaveBeenCalled()
  })
})
