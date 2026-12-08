import type { SupabaseClient } from '@supabase/supabase-js'
import { getSupabaseClient, isSupabaseConfigured } from '../../../14-blog/services/supabaseClient'

function requireClient(): SupabaseClient {
  const client = getSupabaseClient()
  if (!client) {
    throw new Error(
      'Supabase no está configurado en la Academia. Define VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY en el entorno de build.'
    )
  }
  return client
}

/**
 * Cliente único unificado sobre Supabase Central (qrusdsqgygfolxfrafyd).
 * Comparte la misma sesión nativa del Hub y de la Web Principal.
 *
 * Se expone como proxy perezoso para no ocultar la falta de configuración con
 * un `null` casteado: el primer uso real lanza un error explícito y legible.
 */
export const supabase: SupabaseClient = new Proxy({} as SupabaseClient, {
  get(_target, prop) {
    const client = requireClient()
    const value = Reflect.get(client, prop)
    return typeof value === 'function' ? value.bind(client) : value
  },
})

export { isSupabaseConfigured }
