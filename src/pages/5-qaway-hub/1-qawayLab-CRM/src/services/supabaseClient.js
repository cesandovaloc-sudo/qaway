import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || ''
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || ''

export const APP_BASE_URL =
  (import.meta.env.VITE_APP_URL) ||
  (typeof window !== 'undefined' ? window.location.origin : 'https://www.qawaylab.com')

export const isSupabaseConfigured = () => {
  return Boolean(
    supabaseUrl &&
      supabaseAnonKey &&
      supabaseUrl !== 'https://your-project.supabase.co' &&
      !supabaseUrl.includes('placeholder')
  )
}

let client = null

export function getSupabaseClient() {
  if (!isSupabaseConfigured()) return null
  if (!client) {
    client = createClient(supabaseUrl, supabaseAnonKey)
  }
  return client
}