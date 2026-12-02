'use client'

import React, { ButtonHTMLAttributes, PropsWithChildren } from 'react'

export type ButtonVariant = 'primary' | 'secondary' | 'confirm' | 'cancel'

const BASE_BUTTON_STYLES =
  'inline-flex items-center justify-center px-4 py-2 rounded-md font-medium transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-stone-900 dark:focus:ring-stone-300 focus:ring-offset-2 dark:focus:ring-offset-[#161412]'

const VARIANT_BUTTON_STYLES: Record<ButtonVariant, string> = {
  primary:
    'bg-stone-900 text-white hover:bg-stone-800 active:bg-stone-950 dark:bg-stone-100 dark:text-stone-900 dark:hover:bg-stone-200 dark:active:bg-stone-300',
  secondary:
    'bg-stone-100 text-stone-900 border border-stone-300 hover:bg-stone-200 active:bg-stone-300 dark:bg-stone-800 dark:text-stone-100 dark:border-stone-700 dark:hover:bg-stone-700 dark:active:bg-stone-600',
  confirm:
    'bg-emerald-800 text-white hover:bg-emerald-900 active:bg-emerald-950 dark:bg-emerald-700 dark:hover:bg-emerald-600',
  cancel:
    'bg-red-800 text-white hover:bg-red-900 active:bg-red-950 dark:bg-red-700 dark:hover:bg-red-600',
}

export function buttonStyles({
  variant = 'primary',
  className = '',
}: {
  variant?: ButtonVariant
  className?: string
} = {}): string {
  return `${BASE_BUTTON_STYLES} ${VARIANT_BUTTON_STYLES[variant]} ${className}`.trim()
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
}

export default function Button({
  children,
  variant = 'primary',
  className = '',
  ...props
}: PropsWithChildren<ButtonProps>) {
  return (
    <button className={buttonStyles({ variant, className })} {...props}>
      {children}
    </button>
  )
}
