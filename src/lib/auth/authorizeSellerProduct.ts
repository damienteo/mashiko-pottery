import { jsonErrorResponse } from '@/lib/errors/jsonErrorResponse'
import { assertSellerAccess } from '@/lib/auth/assertSellerAccess'
import { prisma } from '@/lib/prisma'
import { validatePotterExists } from '@/lib/validation/validatePotterExists'
import { validateProductExists } from '@/lib/validation/validateProductExists'

/**
 * Verify that `userId` is a SELLER and owns `productId` via its Potter record.
 */
export async function authorizeSellerForProduct(
  userId: string,
  productId: number
) {
  await assertSellerAccess(userId)
  const product = await validateProductExists(productId, prisma)
  const potter = await validatePotterExists(product.potterId, prisma)

  if (potter.userId !== userId) {
    throw jsonErrorResponse('Forbidden', 403)
  }

  return { product, potter }
}
