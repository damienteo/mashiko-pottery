import { Role } from '@/generated/prisma/enums'
import { requireRoleAccess } from '@/lib/auth/apiAuth'
import { jsonErrorResponse } from '@/lib/errors/jsonErrorResponse'
import { prisma } from '@/lib/prisma'

export async function assertSellerAccess(userId: string): Promise<void> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { role: true },
  })

  if (!user || user.role !== Role.SELLER) {
    throw jsonErrorResponse('Forbidden: Seller access only', 403)
  }
}

export async function assertSellerSession(): Promise<string> {
  return requireRoleAccess([Role.SELLER], 'Forbidden: Seller access only')
}
