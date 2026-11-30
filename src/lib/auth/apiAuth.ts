import { Role } from '@/generated/prisma/enums'
import { jsonErrorResponse } from '@/lib/errors/jsonErrorResponse'
import { prisma } from '@/lib/prisma'
import { createClient } from '@/lib/supabase/server'

export interface AuthSessionUser {
  id: string
  email?: string
}

/**
 * Verify a Supabase session via `getUser()` or throw a JSON 401 NextResponse.
 */
export async function requireAuthUser(): Promise<AuthSessionUser> {
  const supabase = await createClient()
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser()

  if (error || !user) {
    throw jsonErrorResponse('Unauthorized', 401)
  }

  return {
    id: user.id,
    email: user.email,
  }
}

/**
 * Verify the signed-in user holds one of `allowedRoles` in Prisma `User`.
 */
export async function requireRoleAccess(
  allowedRoles: readonly Role[],
  forbiddenMessage = 'Forbidden'
): Promise<string> {
  const user = await requireAuthUser()
  const dbUser = await prisma.user.findUnique({
    where: { id: user.id },
    select: { role: true },
  })

  if (!dbUser || !allowedRoles.includes(dbUser.role)) {
    throw jsonErrorResponse(forbiddenMessage, 403)
  }

  return user.id
}

/**
 * Verify a SELLER session and resolve their linked Potter profile, or throw 401/403/404.
 */
export async function requireSellerPotter() {
  const userId = await requireRoleAccess(
    [Role.SELLER],
    'Forbidden: Seller access only'
  )

  const potter = await prisma.potter.findUnique({
    where: { userId },
  })

  if (!potter) {
    throw jsonErrorResponse('Seller profile not found', 404)
  }

  return { userId, potter }
}
