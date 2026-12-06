import { createClient } from '@supabase/supabase-js'

const hasDedicatedClinicaEnv = Boolean(
  import.meta.env.VITE_CLINICA_SUPABASE_URL && import.meta.env.VITE_CLINICA_SUPABASE_ANON_KEY,
)
const supabaseUrl = import.meta.env.VITE_CLINICA_SUPABASE_URL || import.meta.env.VITE_SUPABASE_URL || ''
const supabaseAnonKey = import.meta.env.VITE_CLINICA_SUPABASE_ANON_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY || ''

export const supabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey)

if (!supabaseConfigured) {
  console.error('[Supabase] Credenciales vacías en .env — la app funciona pero sin datos reales.')
}

// Si usa un proyecto Supabase propio (VITE_CLINICA_SUPABASE_*), aísla su storageKey.
// Si comparte el proyecto del Hub, reutiliza la sesión activa del Hub sin doble login.
export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'public-anon-key-placeholder',
  hasDedicatedClinicaEnv
    ? {
        auth: {
          storageKey: 'qaway_clinica_auth_token',
          persistSession: true,
          autoRefreshToken: true,
        },
      }
    : undefined,
)
