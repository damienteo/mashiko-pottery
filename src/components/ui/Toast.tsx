'use client'

import { toast, Toaster, ToastOptions } from 'react-hot-toast'

export function ToasterContainer() {
  return (
    <Toaster
      position="bottom-right"
      containerStyle={{ bottom: 20, right: 16, zIndex: 50 }}
      toastOptions={{
        className:
          'bg-white dark:bg-[#24201c] border-l-4 border-[#9A4D2A] dark:border-[#d47b52] text-stone-900 dark:text-stone-100 shadow-lg dark:shadow-black/40',
        success: { icon: '✅' },
        error: { icon: '❌' },
      }}
    />
  )
}

export const useToast = () => ({
  success: (msg: string, opts?: ToastOptions) => toast.success(msg, opts),
  error: (msg: string, opts?: ToastOptions) => toast.error(msg, opts),
  // info, loading, custom…
})
