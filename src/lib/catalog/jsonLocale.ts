import { Prisma } from '@/generated/prisma/client'
import type { Locale } from '@/types/i18n'

const LOCALES: Locale[] = ['en', 'ja', 'zh']

export interface JsonLocaleOptions {
  mode?: Prisma.QueryMode
}

export function whereJsonLocaleContains(
  field: 'style',
  value: string,
  options?: JsonLocaleOptions
): Prisma.PotterWhereInput
export function whereJsonLocaleContains(
  field: 'title',
  value: string,
  options?: JsonLocaleOptions
): Prisma.ProductWhereInput
export function whereJsonLocaleContains(
  field: 'style' | 'title',
  value: string,
  options?: JsonLocaleOptions
): Prisma.PotterWhereInput | Prisma.ProductWhereInput {
  return {
    OR: LOCALES.map((locale) => ({
      [field]: {
        path: [locale],
        string_contains: value,
        ...(options?.mode ? { mode: options.mode } : {}),
      },
    })),
  }
}
