import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { ImagePlus, Upload, X } from 'lucide-react'
import {
  COURSE_COVER_HINT,
  optimizeAndUploadCourseCover,
} from '@/lib/services/courseCover'

interface CourseCoverFieldProps {
  value: string
  onChange: (url: string) => void
  tenantId?: string | null
  showUrlInput?: boolean
  disabled?: boolean
}

export default function CourseCoverField({
  value,
  onChange,
  tenantId,
  showUrlInput = true,
  disabled = false,
}: CourseCoverFieldProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [uploading, setUploading] = useState(false)
  const [localPreviewUrl, setLocalPreviewUrl] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [imgBroken, setImgBroken] = useState(false)

  useEffect(() => {
    setImgBroken(false)
  }, [value, localPreviewUrl])

  useEffect(() => {
    return () => {
      if (localPreviewUrl) URL.revokeObjectURL(localPreviewUrl)
    }
  }, [localPreviewUrl])

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setError('')
    setUploading(true)
    try {
      const result = await optimizeAndUploadCourseCover(file, tenantId, (preview) => {
        setLocalPreviewUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev)
          return preview
        })
      })
      onChange(result.publicUrl)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudo subir la imagen de portada')
    } finally {
      setUploading(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  function handleRemove() {
    setError('')
    setImgBroken(false)
    setLocalPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev)
      return null
    })
    onChange('')
  }

  const displaySrc = localPreviewUrl || value.trim()
  const showImage = Boolean(displaySrc && !imgBroken)

  return (
    <div className="space-y-3">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleFileChange}
        className="sr-only"
      />

      <div className="relative">
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading || disabled}
          className="relative flex aspect-video w-full flex-col items-center justify-center overflow-hidden rounded-xl border border-dashed border-primary-300/80 bg-gradient-to-br from-[#dbeafe] via-[#eff6ff] to-white p-4 text-center text-[#19283b] transition-colors hover:border-primary-400 cursor-pointer disabled:opacity-60"
        >
          {showImage ? (
            <>
              <img
                src={displaySrc}
                alt="Vista previa de portada"
                onError={() => setImgBroken(true)}
                className="absolute inset-0 h-full w-full object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-black/65 via-black/30 to-transparent px-3 py-2 text-xs text-white">
                <span className="font-medium">
                  {uploading ? 'Optimizando y subiendo WebP...' : 'Clic para cambiar portada'}
                </span>
              </div>
            </>
          ) : (
            <>
              <div className="mb-2.5 flex h-11 w-11 items-center justify-center rounded-xl bg-white/90 text-primary-600 shadow-xs">
                {uploading ? (
                  <Upload className="h-5 w-5 animate-bounce" />
                ) : (
                  <ImagePlus className="h-5 w-5" />
                )}
              </div>
              <p className="text-sm font-bold text-[#19283b]">
                {uploading ? 'Optimizando y subiendo WebP...' : 'Sube una imagen de portada'}
              </p>
              <p className="mt-0.5 text-xs text-surface-500">
                1280 × 720 px (16:9) · JPG, PNG o WebP
              </p>
            </>
          )}
        </button>

        {showImage && !uploading && !disabled && (
          <button
            type="button"
            onClick={handleRemove}
            aria-label="Quitar imagen de portada"
            className="absolute right-2 top-2 z-10 inline-flex h-7 w-7 items-center justify-center rounded-full bg-black/60 text-white transition-colors hover:bg-black/80 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      <p className="text-xs text-surface-500">{COURSE_COVER_HINT}</p>

      {error && (
        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          {error}
        </p>
      )}

      {showUrlInput && (
        <input
          type="url"
          value={value}
          disabled={disabled}
          onChange={(e) => {
            setError('')
            setImgBroken(false)
            if (localPreviewUrl) {
              URL.revokeObjectURL(localPreviewUrl)
              setLocalPreviewUrl(null)
            }
            onChange(e.target.value)
          }}
          placeholder="O pega la URL de una imagen (https://...)"
          className="input-field w-full text-[13px]"
        />
      )}
    </div>
  )
}
