import { NextRequest, NextResponse } from 'next/server'
import type { EmailOtpType } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'
import { parseCallbackParam } from '@/lib/i18n/callback'
import { localeFromPathname } from '@/lib/i18n/path'
import { routing } from '@/i18n/routing'

const ALLOWED_OTP_TYPES: readonly EmailOtpType[] = [
  'signup',
  'invite',
  'magiclink',
  'recovery',
  'email_change',
  'email',
]

function isEmailOtpType(value: string | null): value is EmailOtpType {
  return (
    value !== null && (ALLOWED_OTP_TYPES as readonly string[]).includes(value)
  )
}

export async function GET(req: NextRequest) {
  const { searchParams, origin } = req.nextUrl
  const code = searchParams.get('code')
  const tokenHash = searchParams.get('token_hash')
  const type = searchParams.get('type')
  const nextPath = parseCallbackParam(
    searchParams.get('next') ?? undefined,
    `/${routing.defaultLocale}`
  )
  const fallbackLocale = localeFromPathname(nextPath) ?? routing.defaultLocale

  const supabase = await createClient()

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) {
      return NextResponse.redirect(new URL(nextPath, origin))
    }
  } else if (tokenHash && isEmailOtpType(type)) {
    const { error } = await supabase.auth.verifyOtp({
      type,
      token_hash: tokenHash,
    })
    if (!error) {
      return NextResponse.redirect(new URL(nextPath, origin))
    }
  }

  const loginUrl = new URL(`/${fallbackLocale}/login`, origin)
  loginUrl.searchParams.set('error', 'auth')
  return NextResponse.redirect(loginUrl)
}
