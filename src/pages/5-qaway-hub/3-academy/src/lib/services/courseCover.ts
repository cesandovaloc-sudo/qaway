import { supabase } from '@/lib/supabase'
import { esImagenPermitida, optimizarImagen } from '../../../../y-librerías/services/imageOptimization'

export const COURSE_COVER_MAX_INPUT_BYTES = 10 * 1024 * 1024
export const COURSE_COVER_MAX_OUTPUT_BYTES = 5 * 1024 * 1024
export const COURSE_COVER_HINT =
  'Recomendado: 1280 × 720 px (16:9) · JPG, PNG o WebP · Máx. 5 MB (10 MB antes de optimizar).'

export interface OptimizedCoverResult {
  blob: Blob
  localPreviewUrl: string
  publicUrl: string
}

/**
 * Optimiza la portada de un curso reutilizando el motor oficial de Qaway Hub
 * (`y-librerías/services/imageOptimization.js`) y la sube al bucket `acad_covers`.
 */
export async function optimizeAndUploadCourseCover(
  file: File,
  tenantId?: string | null,
  onLocalPreview?: (previewUrl: string) => void
): Promise<OptimizedCoverResult> {
  if (!esImagenPermitida(file)) {
    throw new Error('Formato no permitido. Usa JPG, PNG o WebP.')
  }
  if (file.size > COURSE_COVER_MAX_INPUT_BYTES) {
    throw new Error('La imagen supera el límite de 10 MB antes de optimizar.')
  }

  const optimizado = await optimizarImagen(file, {
    mode: 'general',
    maxEdge: 1280,
    quality: 0.85,
  })

  if (optimizado.blob.size > COURSE_COVER_MAX_OUTPUT_BYTES) {
    throw new Error('La imagen optimizada supera el límite de 5 MB permitido por el servidor.')
  }

  const localPreviewUrl = URL.createObjectURL(optimizado.blob)
  onLocalPreview?.(localPreviewUrl)

  const folder = tenantId?.trim() || 'global'
  const fileName = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.webp`
  const { error: uploadErr } = await supabase.storage
    .from('acad_covers')
    .upload(fileName, optimizado.blob, { contentType: 'image/webp', upsert: false })

  if (uploadErr) {
    URL.revokeObjectURL(localPreviewUrl)
    throw uploadErr
  }

  const { data: pub } = supabase.storage.from('acad_covers').getPublicUrl(fileName)
  return {
    blob: optimizado.blob,
    localPreviewUrl,
    publicUrl: pub.publicUrl,
  }
}
