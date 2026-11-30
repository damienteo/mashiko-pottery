import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { prisma } from '@/lib/prisma'
import { Role } from '@/generated/prisma/enums'

/**
 * Enforce authentication and role membership in server layouts/pages before
 * rendering privileged UI. Unauthenticated visitors redirect to login; signed-in
 * users without the required role redirect home to avoid login redirect loops.
 */
export async function requirePageRole(
  locale: string,
  requiredRole: Role,
  callbackPath: string
): Promise<string> {
  const supabase = await createClient()
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser()

  if (error || !user) {
    redirect(`/${locale}/login?callback=${encodeURIComponent(callbackPath)}`)
  }

  const dbUser = await prisma.user.findUnique({
    where: { id: user.id },
    select: { role: true },
  })

  if (!dbUser || dbUser.role !== requiredRole) {
    redirect(`/${locale}`)
  }

  return user.id
}
