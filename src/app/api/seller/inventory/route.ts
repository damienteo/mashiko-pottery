import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { assertSellerSession } from '@/lib/auth/assertSellerAccess'
import { localizedText, serializeProduct } from '@/lib/catalog/serialize'
import type { SellerInventoryRow } from '@/types/inventory'

export async function GET() {
  try {
    const userId = await assertSellerSession()

    const potter = await prisma.potter.findUnique({
      where: { userId },
    })

    if (!potter) {
      return NextResponse.json(
        { error: 'Seller profile not found' },
        { status: 404 }
      )
    }

    const products = await prisma.product.findMany({
      where: { potterId: potter.id },
      orderBy: { createdAt: 'desc' },
    })

    const rows: SellerInventoryRow[] = products.map((raw) => {
      const product = serializeProduct(raw)
      const stock = product.stock ?? 0
      return {
        id: String(product.id),
        name: localizedText(product.title, 'en') || `Product #${product.id}`,
        sku: `MP-${product.id}`,
        stock,
        price: product.price,
        active: !product.isDraft && stock > 0,
        potterId: String(product.potterId),
        weight: product.weight ?? undefined,
        category: product.category ?? undefined,
        createdAt: product.createdAt,
        updatedAt: product.updatedAt,
      }
    })

    return NextResponse.json(rows)
  } catch (err) {
    if (err instanceof NextResponse) return err
    console.error('Error fetching seller inventory:', err)
    return NextResponse.json(
      { error: 'Failed to fetch seller inventory' },
      { status: 500 }
    )
  }
}
