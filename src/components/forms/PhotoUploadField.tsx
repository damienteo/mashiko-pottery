'use client'

import { useState, useEffect, useRef } from 'react'
import { useController, Control } from 'react-hook-form'
import type { FieldValues, Path } from 'react-hook-form'
import { useTranslations } from 'next-intl'

import SmartImage from '@/components/ui/SmartImage'
import { useToast } from '@/components/ui/Toast'
import { toR2ThumbUrl } from '@/lib/r2/urls'

interface PhotoUploadFieldProps<T extends FieldValues> {
  name: Path<T>
  control: Control<T>
  label: string
  multiple?: boolean
  getPublicId?: () => string
}

export default function PhotoUploadField<T extends FieldValues>({
  name,
  control,
  label,
  multiple = true,
  getPublicId,
}: PhotoUploadFieldProps<T>) {
  const {
    field,
    fieldState: { error: rhfError },
  } = useController({ name, control })
  const { success, error: toastError } = useToast()
  const t = useTranslations('common')
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const [previews, setPreviews] = useState<
    { url: string; public_id?: string }[]
  >(
    (() => {
      const v = field.value as unknown
      if (multiple) {
        if (Array.isArray(v)) {
          return (v as unknown[]).map((item) =>
            typeof item === 'string' ? { url: item } : (item as { url: string })
          )
        }
        return []
      } else {
        if (typeof v === 'string' && v) return [{ url: v }]
        return []
      }
    })()
  )

  const [isUploading, setIsUploading] = useState(false)

  const handleFilesSelected = async (files: FileList | null) => {
    if (!files || files.length === 0) return

    const basePublicId = getPublicId?.()
    const folder =
      basePublicId?.split('/')?.slice(0, -1)?.join('/') || 'drafts/uploads'
    const baseName = basePublicId?.split('/').pop()

    setIsUploading(true)
    try {
      const selected = multiple ? Array.from(files) : [files[0]]
      const uploaded: { url: string; public_id?: string }[] = []

      for (const file of selected) {
        const formData = new FormData()
        formData.append('file', file)
        formData.append('folder', folder)
        if (!multiple && baseName) {
          formData.append('publicId', baseName)
        }

        const res = await fetch('/api/upload', {
          method: 'POST',
          body: formData,
        })
        if (!res.ok) {
          throw new Error(`Upload failed (${res.status})`)
        }
        const data = (await res.json()) as {
          url?: string
          public_id?: string
        }
        if (!data.url) {
          throw new Error('Missing uploaded URL')
        }
        uploaded.push({ url: data.url, public_id: data.public_id })
      }

      setPreviews((prev) => {
        const next = multiple ? [...prev, ...uploaded] : uploaded.slice(0, 1)
        if (multiple) {
          field.onChange(next.map((p) => p.url))
        } else {
          field.onChange(next[0]?.url ?? '')
        }
        return next
      })
      success(t('photo-upload.uploadSuccess'))
    } catch {
      toastError(t('photo-upload.uploadFail'))
    } finally {
      setIsUploading(false)
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }

  const removeImage = (index: number) => {
    const updated = [...previews]
    updated.splice(index, 1)
    setPreviews(updated)
    if (multiple) {
      field.onChange(updated.map((p) => p.url))
    } else {
      field.onChange(updated[0]?.url ?? '')
    }
  }

  useEffect(() => {
    const v = field.value as unknown
    if (multiple) {
      if (Array.isArray(v)) {
        setPreviews(
          (v as unknown[]).map((item) =>
            typeof item === 'string' ? { url: item } : (item as { url: string })
          )
        )
      }
    } else {
      if (typeof v === 'string') setPreviews(v ? [{ url: v }] : [])
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [multiple, field.value])

  return (
    <div>
      <label className="block font-medium mb-2">{label}</label>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
        multiple={multiple}
        className="hidden"
        onChange={(e) => void handleFilesSelected(e.target.files)}
      />
      <button
        type="button"
        onClick={() => fileInputRef.current?.click()}
        className={`px-4 py-2 rounded text-white ${rhfError ? 'bg-red-600' : 'bg-blue-600'}`}
        disabled={isUploading}
        aria-label={t('photo-upload.ariaAddImage')}
        title={t('photo-upload.ariaAddImage')}
      >
        {isUploading ? '…' : label}
      </button>
      <div
        className={`flex flex-wrap gap-3 mt-3 ${rhfError ? 'ring-1 ring-red-500/60 rounded-md p-2' : ''}`}
      >
        {previews.map((img, index) => (
          <div key={index} className="relative w-24 h-24">
            <SmartImage
              src={toR2ThumbUrl(img.url)}
              alt={`photo-${index}`}
              fill
              sizes="96px"
              className="rounded object-cover"
            />
            <button
              type="button"
              onClick={() => removeImage(index)}
              className="absolute top-0 right-0 bg-black bg-opacity-50 text-white text-xs p-1 rounded-bl"
              aria-label={t('photo-upload.removeImage')}
              title={t('photo-upload.removeImage')}
            >
              {t('photo-upload.removeImage')}
            </button>
          </div>
        ))}
      </div>
      {rhfError?.message && (
        <p className="mt-2 text-sm text-red-600 dark:text-red-400">
          {String(rhfError.message)}
        </p>
      )}
    </div>
  )
}
