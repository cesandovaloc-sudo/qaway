import { supabase } from '@/lib/supabase'
import { invalidateQuery } from './queryCache'

/**
 * Contrato real de la RPC central `acad_update_lesson_progress`.
 *
 * La función es `SECURITY DEFINER` y usa `auth.uid()` internamente; por eso el
 * cliente NUNCA envía `student_id`. Firma verificada contra Supabase Central:
 *   acad_update_lesson_progress(
 *     p_lesson_id uuid,
 *     p_seconds_watched integer DEFAULT 0,
 *     p_last_position integer DEFAULT 0,
 *     p_completed boolean DEFAULT false
 *   ) RETURNS acad_progress
 *
 * `p_seconds_watched` es la posición máxima alcanzada (el servidor aplica
 * GREATEST) y `p_last_position` es el punto de reanudación (puede retroceder).
 */
export interface LessonProgressRow {
  id: string
  student_id: string
  lesson_id: string
  completed: boolean
  completed_at: string | null
  seconds_watched: number
  total_watch_time: number
  last_position: number
  created_at: string
  updated_at: string
}

export interface LessonProgressInput {
  /** Posición máxima alcanzada en segundos. */
  secondsWatched: number
  /** Posición actual para reanudar en segundos. */
  lastPosition: number
  /** Marca la lección como completada. */
  completed?: boolean
}

function toNonNegativeInt(value: number) {
  if (!Number.isFinite(value) || value < 0) return 0
  return Math.floor(value)
}

export async function updateLessonProgressV2(
  lessonId: string,
  input: LessonProgressInput,
): Promise<LessonProgressRow | null> {
  const { data, error } = await supabase.rpc('acad_update_lesson_progress', {
    p_lesson_id: lessonId,
    p_seconds_watched: toNonNegativeInt(input.secondsWatched),
    p_last_position: toNonNegativeInt(input.lastPosition),
    p_completed: Boolean(input.completed),
  })

  if (error) throw error
  // Cualquier vista que esté mostrando progreso debe refrescarse.
  invalidateQuery('progress')
  return (data as LessonProgressRow | null) ?? null
}
