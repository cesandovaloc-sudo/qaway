import type { SupabaseClient } from '@supabase/supabase-js'
import { getSupabaseClient } from '../../../14-blog/services/supabaseClient'

/**
 * Cliente único unificado sobre Supabase Central (qrusdsqgygfolxfrafyd).
 * Comparte la misma sesión nativa del Hub y de la Web Principal.
 */
export const supabase = getSupabaseClient() as SupabaseClient
