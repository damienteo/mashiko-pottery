import { prisma } from '@/lib/prisma'
import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function assertSellerAccess(userId: string): Promise<void> {
  const user = await prisma.user.findUnique({ where: { id: userId } })

  if (!user || user.role !== 'SELLER') {
    throw new NextResponse('Forbidden: Seller access only', { status: 403 })
  }
}

export async function assertSellerSession(): Promise<string> {
  const supabase = await createClient()
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser()

  if (error || !user) {
    throw new NextResponse('Unauthorized', { status: 401 })
  }

  await assertSellerAccess(user.id)
  return user.id
}
