import { supabase } from '@/lib/supabase'

/**
 * Rutas de aprendizaje guardadas por el estudiante.
 * Persisten en `acad_saved_paths` con RLS por `student_id = auth.uid()`.
 */
export async function getSavedPaths(): Promise<string[]> {
  const { data, error } = await supabase
    .from('acad_saved_paths')
    .select('path_name')
    .order('created_at', { ascending: false })

  if (error) throw error
  return ((data || []) as Array<{ path_name: string }>).map((row) => row.path_name)
}

export async function addSavedPath(pathName: string): Promise<void> {
  const name = pathName.trim()
  if (!name) throw new Error('Ruta inválida')

  const { data: authData, error: authError } = await supabase.auth.getUser()
  if (authError) throw authError

  const userId = authData.user?.id
  if (!userId) throw new Error('Necesitas iniciar sesión para guardar rutas')

  const { error } = await supabase.from('acad_saved_paths').upsert(
    { student_id: userId, path_name: name },
    { onConflict: 'student_id,path_name', ignoreDuplicates: true },
  )

  if (error) throw error
}

export async function removeSavedPath(pathName: string): Promise<void> {
  const name = pathName.trim()
  if (!name) return

  const { error } = await supabase.from('acad_saved_paths').delete().eq('path_name', name)
  if (error) throw error
}
