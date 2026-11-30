import { NextResponse } from 'next/server'

const mockGetUser = jest.fn()
jest.mock('@/lib/supabase/server', () => ({
  createClient: async () => ({
    auth: {
      getUser: mockGetUser,
    },
  }),
}))

const mockUserFindUnique = jest.fn()
const mockPotterFindUnique = jest.fn()
jest.mock('@/lib/prisma', () => ({
  prisma: {
    user: {
      findUnique: (...args: unknown[]) => mockUserFindUnique(...args),
    },
    potter: {
      findUnique: (...args: unknown[]) => mockPotterFindUnique(...args),
    },
  },
}))

import { Role } from '@/generated/prisma/enums'
import {
  requireAuthUser,
  requireRoleAccess,
  requireSellerPotter,
} from '@/lib/auth/apiAuth'

describe('apiAuth helpers', () => {
  beforeEach(() => {
    mockGetUser.mockReset()
    mockUserFindUnique.mockReset()
    mockPotterFindUnique.mockReset()
  })

  it('rejects unauthenticated requests with 401 JSON NextResponse', async () => {
    mockGetUser.mockResolvedValue({ data: { user: null }, error: null })

    let thrown: unknown
    try {
      await requireAuthUser()
    } catch (err) {
      thrown = err
    }
    expect(thrown).toBeInstanceOf(NextResponse)
    expect((thrown as NextResponse).status).toBe(401)
  })

  it('rejects users without an allowed role with 403 JSON NextResponse', async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: 'u-1', email: 'u@example.com' } },
      error: null,
    })
    mockUserFindUnique.mockResolvedValue({ role: Role.CUSTOMER })

    let thrown: unknown
    try {
      await requireRoleAccess([Role.ADMIN, Role.SELLER], 'Forbidden custom')
    } catch (err) {
      thrown = err
    }
    expect(thrown).toBeInstanceOf(NextResponse)
    expect((thrown as NextResponse).status).toBe(403)
    await expect((thrown as NextResponse).json()).resolves.toEqual({
      error: 'Forbidden custom',
    })
  })

  it('resolves linked Potter profile for seller requests or throws 404', async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: 'seller-1' } },
      error: null,
    })
    mockUserFindUnique.mockResolvedValue({ role: Role.SELLER })
    mockPotterFindUnique.mockResolvedValue(null)

    let thrown: unknown
    try {
      await requireSellerPotter()
    } catch (err) {
      thrown = err
    }
    expect(thrown).toBeInstanceOf(NextResponse)
    expect((thrown as NextResponse).status).toBe(404)

    const potter = { id: 9, userId: 'seller-1' }
    mockPotterFindUnique.mockResolvedValue(potter)
    await expect(requireSellerPotter()).resolves.toEqual({
      userId: 'seller-1',
      potter,
    })
  })
})
