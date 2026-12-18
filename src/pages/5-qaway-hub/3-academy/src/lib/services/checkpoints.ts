import { supabase } from '@/lib/supabase'
import type { VideoCheckpoint, VideoCheckpointInput } from '@/lib/types'

const CHECKPOINT_SELECT =
  'id, lesson_id, at_second, kind, prompt, options, correct_index, explanation, is_required, sort_order, created_at, updated_at'

/** Formatea segundos a `MM:SS`, o `H:MM:SS` si es >= 3600. */
export function formatSeconds(sec: number): string {
  const total = Math.max(0, Math.floor(Number.isFinite(sec) ? sec : 0))
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const seconds = total % 60
  const mm = String(minutes).padStart(2, '0')
  const ss = String(seconds).padStart(2, '0')
  if (hours > 0) {
    return `${hours}:${mm}:${ss}`
  }
  return `${mm}:${ss}`
}

/** Lista los checkpoints de una lección ordenados por segundo y orden de aparición. */
export async function getLessonCheckpoints(lessonId: string): Promise<VideoCheckpoint[]> {
  const { data, error } = await supabase
    .from('acad_video_checkpoints')
    .select(CHECKPOINT_SELECT)
    .eq('lesson_id', lessonId)
    .order('at_second', { ascending: true })
    .order('sort_order', { ascending: true })

  if (error) throw error
  return (data as VideoCheckpoint[]) || []
}

/** Crea un checkpoint de video en la lección indicada. */
export async function createVideoCheckpoint(
  lessonId: string,
  input: VideoCheckpointInput,
): Promise<VideoCheckpoint> {
  const { data, error } = await supabase
    .from('acad_video_checkpoints')
    .insert({
      lesson_id: lessonId,
      at_second: Math.max(0, Math.floor(input.at_second)),
      kind: input.kind,
      prompt: input.prompt.trim(),
      options: input.options ?? null,
      correct_index: input.correct_index ?? null,
      explanation: input.explanation?.trim() || null,
      is_required: input.is_required ?? false,
      sort_order: input.sort_order ?? 0,
    })
    .select(CHECKPOINT_SELECT)
    .single()

  if (error) throw error
  return data as VideoCheckpoint
}

/** Actualiza los campos provistos de un checkpoint existente. */
export async function updateVideoCheckpoint(
  id: string,
  input: Partial<VideoCheckpointInput>,
): Promise<VideoCheckpoint> {
  const payload: Record<string, unknown> = {}
  if (input.at_second !== undefined) payload.at_second = Math.max(0, Math.floor(input.at_second))
  if (input.kind !== undefined) payload.kind = input.kind
  if (input.prompt !== undefined) payload.prompt = input.prompt.trim()
  if (input.options !== undefined) payload.options = input.options
  if (input.correct_index !== undefined) payload.correct_index = input.correct_index
  if (input.explanation !== undefined) payload.explanation = input.explanation?.trim() || null
  if (input.is_required !== undefined) payload.is_required = input.is_required
  if (input.sort_order !== undefined) payload.sort_order = input.sort_order

  const { data, error } = await supabase
    .from('acad_video_checkpoints')
    .update(payload)
    .eq('id', id)
    .select(CHECKPOINT_SELECT)
    .single()

  if (error) throw error
  return data as VideoCheckpoint
}

/** Elimina un checkpoint de video. */
export async function deleteVideoCheckpoint(id: string): Promise<void> {
  const { error } = await supabase.from('acad_video_checkpoints').delete().eq('id', id)
  if (error) throw error
}
