import { PrismaClient } from '@/generated/prisma/client'
import { jsonErrorResponse } from '@/lib/errors/jsonErrorResponse'

export const validateProductExists = async (
  productId: number,
  prisma: PrismaClient
) => {
  const product = await prisma.product.findUnique({
    where: { id: productId },
  })

  if (!product) {
    throw jsonErrorResponse('Product not found', 404)
  }

  return product
}
