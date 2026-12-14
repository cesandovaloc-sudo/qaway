import { supabase } from '@/lib/supabase'

export interface TaskItem {
  id: string
  title: string
  description?: string | null
  due_days?: number | null
  created_at?: string
}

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

export async function getLessonTasks(lessonId: string): Promise<TaskItem[]> {
  const { data, error } = await supabase
    .from('acad_tasks')
    .select('id, title, description, due_days')
    .eq('lesson_id', lessonId)

  if (error) throw error
  return (data as TaskItem[]) || []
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
    .select('id, title, description, due_days, created_at')
    .single()

  if (error) throw error
  return data as TaskItem
}

export async function deleteLessonTask(taskId: string): Promise<void> {
  const { error } = await supabase.from('acad_tasks').delete().eq('id', taskId)
  if (error) throw error
}
