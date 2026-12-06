import type { SupabaseClient } from '@supabase/supabase-js'
import { getSupabaseClient } from '../../pages/5-qaway-hub/blog-editor/services/supabaseClient'

/**
 * Cliente unificado de Academy sobre Supabase Central (qrusdsqgygfolxfrafyd).
 * Reutiliza la instancia singleton central para evitar múltiples clientes y sesiones.
 */
const centralClient = getSupabaseClient() as SupabaseClient | null

export const academyConfigured = Boolean(centralClient)

export const academyClient: SupabaseClient | null = centralClient

export function getAcademyUrl(): string {
  return (import.meta.env.VITE_ACADEMY_URL as string | undefined) ?? ''
}

export function getAcademyAssetsUrl(): string {
  return (import.meta.env.VITE_PUBLIC_ASSETS_URL as string | undefined) ?? ''
}
