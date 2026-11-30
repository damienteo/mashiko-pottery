'use client'

import React, { ButtonHTMLAttributes, PropsWithChildren } from 'react'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'confirm' | 'cancel'
}

export default function Button({
  children,
  variant = 'primary',
  className = '',
  ...props
}: PropsWithChildren<ButtonProps>) {
  const baseStyles =
    'px-4 py-2 rounded-md font-medium transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-stone-900 dark:focus:ring-stone-300 focus:ring-offset-2 dark:focus:ring-offset-[#161412]'
  const variantStyles =
    variant === 'primary'
      ? 'bg-stone-900 text-white hover:bg-stone-800 active:bg-stone-950 dark:bg-stone-100 dark:text-stone-900 dark:hover:bg-stone-200 dark:active:bg-stone-300'
      : variant === 'secondary'
        ? 'bg-stone-100 text-stone-900 border border-stone-300 hover:bg-stone-200 active:bg-stone-300 dark:bg-stone-800 dark:text-stone-100 dark:border-stone-700 dark:hover:bg-stone-700 dark:active:bg-stone-600'
        : variant === 'confirm'
          ? 'bg-emerald-800 text-white hover:bg-emerald-900 active:bg-emerald-950 dark:bg-emerald-700 dark:hover:bg-emerald-600'
          : 'bg-red-800 text-white hover:bg-red-900 active:bg-red-950 dark:bg-red-700 dark:hover:bg-red-600'

  return (
    <button
      className={`${baseStyles} ${variantStyles} ${className}`}
      {...props}
    >
      {children}
    </button>
  )
}
