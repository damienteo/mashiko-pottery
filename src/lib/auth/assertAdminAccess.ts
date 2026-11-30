import { Role } from '@/generated/prisma/enums'
import { requireRoleAccess } from '@/lib/auth/apiAuth'

export async function assertAdminAccess(): Promise<string> {
  return requireRoleAccess([Role.ADMIN], 'Forbidden: Admin access only')
}
