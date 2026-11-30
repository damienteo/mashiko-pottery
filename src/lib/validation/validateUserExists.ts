import { jsonErrorResponse } from '@/lib/errors/jsonErrorResponse'
import { prisma } from '@/lib/prisma'

export async function validateUserExists(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } })

  if (!user) {
    throw jsonErrorResponse('User not found', 404)
  }

  return user
}
