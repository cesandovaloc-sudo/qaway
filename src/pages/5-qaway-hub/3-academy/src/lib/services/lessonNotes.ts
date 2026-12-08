import { supabase } from '@/lib/supabase'

/**
 * Notas privadas del estudiante por lección.
 * Persisten en `acad_lesson_notes` con RLS por `student_id = auth.uid()`.
 */
export async function getLessonNote(lessonId: string): Promise<string | null> {
  if (!lessonId) return null

  const { data, error } = await supabase
    .from('acad_lesson_notes')
    .select('content')
    .eq('lesson_id', lessonId)
    .maybeSingle()

  if (error) throw error
  return (data as { content?: string } | null)?.content ?? null
}

export async function saveLessonNote(lessonId: string, content: string): Promise<void> {
  if (!lessonId) throw new Error('Lección inválida')

  const { data: authData, error: authError } = await supabase.auth.getUser()
  if (authError) throw authError

  const userId = authData.user?.id
  if (!userId) throw new Error('Necesitas iniciar sesión para guardar notas')

  const { error } = await supabase.from('acad_lesson_notes').upsert(
    {
      student_id: userId,
      lesson_id: lessonId,
      content,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'student_id,lesson_id' },
  )

  if (error) throw error
}
