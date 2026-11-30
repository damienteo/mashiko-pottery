import { PrismaClient } from '@/generated/prisma/client'
import { jsonErrorResponse } from '@/lib/errors/jsonErrorResponse'

export const validatePotterExists = async (
  potterId: number,
  prisma: PrismaClient
) => {
  const potter = await prisma.potter.findUnique({
    where: { id: potterId },
  })

  if (!potter) {
    throw jsonErrorResponse('Potter not found', 404)
  }

  return potter
}
