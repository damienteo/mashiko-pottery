'use client'

import { toast, Toaster, ToastOptions } from 'react-hot-toast'

export function ToasterContainer() {
  return (
    <Toaster
      position="bottom-right"
      containerStyle={{ bottom: 20, right: 16, zIndex: 50 }}
      toastOptions={{
        className:
          'bg-white border-l-4 border-[#9A4D2A] text-stone-900 shadow-lg',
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
