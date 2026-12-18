import { supabase } from '@/lib/supabase'

const TASK_ATTACHMENT_BUCKET = 'acad_resources'
const TASK_ATTACHMENT_SIGNED_SECONDS = 3600
export const MAX_TASK_ATTACHMENT_BYTES = 20 * 1024 * 1024

const TASK_SELECT = 'id, title, description, due_days, created_at, attachment_path, attachment_name'

export interface TaskItem {
  id: string
  title: string
  description?: string | null
  due_days?: number | null
  created_at?: string
  /** Ruta interna en Storage. Nunca se expone como URL pública. */
  attachment_path?: string | null
  attachment_name?: string | null
  /** URL firmada calculada en lectura; no existe en la BD. */
  attachment_url?: string | null
}

export type SubmissionStatus = 'pending' | 'approved' | 'needs_changes' | 'rejected'

export interface Submission {
  id: string
  file_url?: string | null
  notes?: string | null
  status?: string | null
  grade?: number | null
  feedback?: string | null
  submitted_at?: string | null
  reviewed_at?: string | null
  student?: { id: string; full_name: string | null; avatar_url: string | null } | null
  task?: {
    id: string
    title: string
    lesson?: {
      module?: {
        course?: { id: string; title: string; instructor_id: string } | null
      } | null
    } | null
  } | null
}

/**
 * Normaliza estados de entrega. La BD (`acad_submissions.status`) acepta
 * `pending`, `approved`, `rejected` y `needs_changes`; algunas vistas antiguas
 * usaban `reviewed`/`returned`/`needs_revision`, que se mapean a su equivalente.
 */
export function normalizeSubmissionStatus(status?: string | null): SubmissionStatus {
  if (status === 'approved') return 'approved'
  if (status === 'rejected' || status === 'returned') return 'rejected'
  if (status === 'needs_changes' || status === 'reviewed' || status === 'needs_revision') {
    return 'needs_changes'
  }
  return 'pending'
}

function safeFilePart(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80)
}

/** Resuelve las rutas internas a URLs firmadas en un solo lote. */
async function resolveTaskAttachmentUrls<T extends TaskItem>(tasks: T[]): Promise<T[]> {
  const paths = tasks
    .map((task) => task.attachment_path)
    .filter((path): path is string => Boolean(path))

  if (paths.length === 0) return tasks

  try {
    const { data, error } = await supabase.storage
      .from(TASK_ATTACHMENT_BUCKET)
      .createSignedUrls(paths, TASK_ATTACHMENT_SIGNED_SECONDS)
    if (error) throw error

    const signedByPath = new Map<string, string | null>()
    for (const item of data || []) {
      if (item.path) signedByPath.set(item.path, item.signedUrl || null)
    }
    for (const task of tasks) {
      if (task.attachment_path) {
        task.attachment_url = signedByPath.get(task.attachment_path) ?? null
      }
    }
  } catch {
    for (const task of tasks) {
      if (task.attachment_path) task.attachment_url = null
    }
  }

  return tasks
}

export async function getLessonTasks(lessonId: string): Promise<TaskItem[]> {
  const { data, error } = await supabase
    .from('acad_tasks')
    .select(TASK_SELECT)
    .eq('lesson_id', lessonId)

  if (error) throw error
  return resolveTaskAttachmentUrls((data as TaskItem[]) || [])
}

export async function getSubmissions(
  taskId: string,
  options: { status?: string } = {},
): Promise<Submission[]> {
  let query = supabase
    .from('acad_submissions')
    .select(`
      id, file_url, notes, status, grade, feedback, submitted_at, reviewed_at,
      student:student_id (id, full_name, avatar_url)
    `)
    .eq('task_id', taskId)

  if (options.status) query = query.eq('status', options.status)
  query = query.order('submitted_at', { ascending: false })

  const { data, error } = await query
  if (error) throw error
  return (data as unknown as Submission[]) || []
}

export async function submitTask(
  taskId: string,
  studentId: string,
  { file_url, notes }: { file_url?: string | null; notes?: string | null },
): Promise<Submission> {
  const { data, error } = await supabase
    .from('acad_submissions')
    .insert({ task_id: taskId, student_id: studentId, file_url, notes })
    .select()
    .single()

  if (error) throw error
  return data as unknown as Submission
}

export async function reviewSubmission(
  submissionId: string,
  { status, grade, feedback }: { status: string; grade?: number | null; feedback?: string | null },
): Promise<Submission> {
  const { data, error } = await supabase
    .from('acad_submissions')
    .update({ status, grade, feedback, reviewed_at: new Date().toISOString() })
    .eq('id', submissionId)
    .select()
    .single()

  if (error) throw error
  return data as unknown as Submission
}

export async function getPendingSubmissions(teacherId: string): Promise<Submission[]> {
  const { data, error } = await supabase
    .from('acad_submissions')
    .select(`
      id, status, submitted_at,
      task:acad_tasks (
        id, title,
        lesson:acad_lessons (
          module:acad_modules (
            course:acad_courses (
              id, title, instructor_id
            )
          )
        )
      ),
      student:student_id (id, full_name)
    `)
    .eq('status', 'pending')
    .eq('task.lesson.module.course.instructor_id', teacherId)
    .order('submitted_at', { ascending: false })

  if (error) throw error
  return (data as unknown as Submission[]) || []
}

export async function createLessonTask(
  lessonId: string,
  payload: { title: string; description?: string | null; due_days?: number | null },
): Promise<TaskItem> {
  const { data, error } = await supabase
    .from('acad_tasks')
    .insert({
      lesson_id: lessonId,
      title: payload.title.trim(),
      description: payload.description?.trim() || null,
      due_days: payload.due_days ?? null,
    })
    .select(TASK_SELECT)
    .single()

  if (error) throw error
  return data as TaskItem
}

/** Sube el archivo al bucket privado y devuelve su ruta interna. */
async function uploadTaskFile(courseId: string, taskId: string, file: File): Promise<string> {
  if (file.size > MAX_TASK_ATTACHMENT_BYTES) {
    throw new Error('El archivo supera el límite permitido de 20 MB.')
  }

  const baseName = safeFilePart(file.name.replace(/\.[^.]+$/, '')) || 'archivo'
  const rawExt = file.name.includes('.') ? file.name.split('.').pop() || '' : ''
  const ext = safeFilePart(rawExt) || 'bin'
  const storagePath = `${courseId}/tasks/${taskId}/${Date.now()}-${baseName}.${ext}`

  const { error } = await supabase.storage
    .from(TASK_ATTACHMENT_BUCKET)
    .upload(storagePath, file, { cacheControl: '3600', upsert: false })
  if (error) throw error
  return storagePath
}

/**
 * Sube el adjunto al bucket privado y guarda solo la ruta interna en la tarea.
 * Si falla la escritura en BD, retira el archivo para no dejar huérfano.
 */
export async function uploadTaskAttachment({
  courseId,
  taskId,
  file,
}: {
  courseId: string
  taskId: string
  file: File
}): Promise<TaskItem> {
  const storagePath = await uploadTaskFile(courseId, taskId, file)

  const { data, error } = await supabase
    .from('acad_tasks')
    .update({ attachment_path: storagePath, attachment_name: file.name })
    .eq('id', taskId)
    .select(TASK_SELECT)
    .single()

  if (error) {
    await supabase.storage.from(TASK_ATTACHMENT_BUCKET).remove([storagePath])
    throw error
  }

  const [resolved] = await resolveTaskAttachmentUrls([data as TaskItem])
  return resolved
}

/** Crea la tarea y, si hay archivo, lo adjunta. Si falla el adjunto, retira la tarea. */
export async function createLessonTaskWithAttachment(
  lessonId: string,
  courseId: string,
  payload: { title: string; description?: string | null; due_days?: number | null },
  file?: File | null,
): Promise<TaskItem> {
  const created = await createLessonTask(lessonId, payload)
  if (!file) return created

  try {
    return await uploadTaskAttachment({ courseId, taskId: created.id, file })
  } catch (error) {
    await deleteLessonTask(created.id).catch(() => {})
    throw error
  }
}

/** Actualiza campos editables de la tarea. Los adjuntos se gestionan aparte. */
export async function updateLessonTask(
  taskId: string,
  payload: { title: string; description?: string | null; due_days?: number | null },
): Promise<TaskItem> {
  const { data, error } = await supabase
    .from('acad_tasks')
    .update({
      title: payload.title.trim(),
      description: payload.description?.trim() || null,
      due_days: payload.due_days ?? null,
    })
    .eq('id', taskId)
    .select(TASK_SELECT)
    .single()

  if (error) throw error
  const [resolved] = await resolveTaskAttachmentUrls([data as TaskItem])
  return resolved
}

/**
 * Edita la tarea y, si se eligió un archivo nuevo, sustituye el adjunto en una
 * sola escritura de BD. El archivo anterior se retira solo después del update.
 */
export async function updateLessonTaskWithAttachment({
  courseId,
  taskId,
  title,
  description,
  dueDays,
  file,
  previousPath,
}: {
  courseId: string
  taskId: string
  title: string
  description?: string | null
  dueDays?: number | null
  file?: File | null
  previousPath?: string | null
}): Promise<TaskItem> {
  if (!file) {
    return updateLessonTask(taskId, { title, description, due_days: dueDays })
  }

  const storagePath = await uploadTaskFile(courseId, taskId, file)
  const values: Record<string, unknown> = {
    title: title.trim(),
    description: description?.trim() || null,
    due_days: dueDays ?? null,
    attachment_path: storagePath,
    attachment_name: file.name,
  }

  const { data, error } = await supabase
    .from('acad_tasks')
    .update(values)
    .eq('id', taskId)
    .select(TASK_SELECT)
    .single()

  if (error) {
    await supabase.storage.from(TASK_ATTACHMENT_BUCKET).remove([storagePath])
    throw error
  }

  if (previousPath && previousPath !== storagePath) {
    await supabase.storage.from(TASK_ATTACHMENT_BUCKET).remove([previousPath])
  }

  const [resolved] = await resolveTaskAttachmentUrls([data as TaskItem])
  return resolved
}

/** Quita el adjunto de la BD y después el archivo de Storage. */
export async function removeTaskAttachment(
  taskId: string,
  attachmentPath?: string | null,
): Promise<TaskItem> {
  const { data, error } = await supabase
    .from('acad_tasks')
    .update({ attachment_path: null, attachment_name: null })
    .eq('id', taskId)
    .select(TASK_SELECT)
    .single()

  if (error) throw error
  if (attachmentPath) {
    await supabase.storage.from(TASK_ATTACHMENT_BUCKET).remove([attachmentPath])
  }
  return data as TaskItem
}

export async function deleteLessonTask(taskId: string): Promise<void> {
  const { error } = await supabase.from('acad_tasks').delete().eq('id', taskId)
  if (error) throw error
}

/** Borra la tarea y su archivo adjunto, si existe. */
export async function deleteLessonTaskWithAttachment(
  taskId: string,
  attachmentPath?: string | null,
): Promise<void> {
  await deleteLessonTask(taskId)
  if (attachmentPath) {
    await supabase.storage.from(TASK_ATTACHMENT_BUCKET).remove([attachmentPath])
  }
}
