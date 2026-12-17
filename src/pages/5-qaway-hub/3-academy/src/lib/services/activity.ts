import { supabase } from '@/lib/supabase'

export interface ActivityUser {
  id: string
  full_name: string | null
  avatar_url: string | null
}

export interface RecentActivityItem {
  id: string
  action: string
  entity_type: string
  metadata: Record<string, unknown> | null
  created_at: string
  user: ActivityUser | ActivityUser[] | null
}

export async function logActivity(
  userId: string,
  action: string,
  entityType: string,
  entityId: string | null,
  metadata: Record<string, unknown> = {},
  tenantId?: string | null,
): Promise<void> {
  const { error } = await supabase
    .from('acad_activity_logs')
    .insert({
      user_id: userId,
      action,
      entity_type: entityType,
      entity_id: entityId,
      metadata,
      tenant_id: tenantId ?? null,
    })

  if (error) console.error('Failed to log activity:', error)
}

export async function getRecentActivity(
  limit = 10,
  tenantId?: string | null,
): Promise<RecentActivityItem[]> {
  const safeLimit = Math.max(1, Math.min(10, Math.trunc(limit) || 10))
  let logsQuery = supabase
    .from('acad_activity_logs')
    .select(`
      id, action, entity_type, metadata, created_at,
      user:user_id (id, full_name, avatar_url)
    `)
    .order('created_at', { ascending: false })
    .limit(safeLimit)

  if (tenantId) {
    logsQuery = logsQuery.eq('tenant_id', tenantId)
  }

  const { data, error } = await logsQuery
  if (error) throw error

  if (data && data.length > 0) {
    return data.map((row) => ({
      id: row.id,
      action: row.action,
      entity_type: row.entity_type,
      metadata: (row.metadata as Record<string, unknown> | null) ?? null,
      created_at: row.created_at,
      user: Array.isArray(row.user) ? (row.user[0] ?? null) : (row.user ?? null),
    }))
  }

  let coursesQ = supabase
    .from('acad_courses')
    .select('id, title, status, instructor_id, created_at')
    .order('created_at', { ascending: false })
    .limit(safeLimit)
  if (tenantId) coursesQ = coursesQ.eq('tenant_id', tenantId)

  let enrollmentsQ = supabase
    .from('acad_enrollments')
    .select('id, student_id, course_id, enrolled_at')
    .order('enrolled_at', { ascending: false })
    .limit(safeLimit)
  if (tenantId) enrollmentsQ = enrollmentsQ.eq('tenant_id', tenantId)

  let submissionsQ = supabase
    .from('acad_submissions')
    .select(
      'id, student_id, submitted_at, task:acad_tasks!inner(title, lesson:acad_lessons!inner(module:acad_modules!inner(course:acad_courses!inner(tenant_id))))',
    )
    .order('submitted_at', { ascending: false })
    .limit(safeLimit)
  if (tenantId) submissionsQ = submissionsQ.eq('task.lesson.module.course.tenant_id', tenantId)

  const [coursesRes, enrollmentsRes, submissionsRes] = await Promise.all([
    coursesQ,
    enrollmentsQ,
    submissionsQ,
  ])

  if (coursesRes.error) throw coursesRes.error
  if (enrollmentsRes.error) throw enrollmentsRes.error
  if (submissionsRes.error) throw submissionsRes.error

  const courses = coursesRes.data || []
  const enrollments = enrollmentsRes.data || []
  const submissions = submissionsRes.data || []

  const userIds = Array.from(
    new Set(
      [
        ...courses.map((c) => c.instructor_id),
        ...enrollments.map((e) => e.student_id),
        ...submissions.map((s) => s.student_id),
      ].filter((id): id is string => Boolean(id)),
    ),
  )

  const usersMap = new Map<string, ActivityUser>()
  if (userIds.length > 0) {
    const { data: usersData, error: usersErr } = await supabase
      .from('core_users')
      .select('id, full_name, avatar_url')
      .in('id', userIds)
    if (usersErr) throw usersErr
    for (const u of (usersData || []) as ActivityUser[]) {
      usersMap.set(u.id, u)
    }
  }

  const fallbackEvents: RecentActivityItem[] = [
    ...courses
      .filter((c) => Boolean(c.created_at))
      .map((c) => ({
        id: `course-${c.id}`,
        action: `Curso creado: ${c.title}`,
        entity_type: 'course',
        metadata: { status: c.status },
        created_at: c.created_at as string,
        user: c.instructor_id ? (usersMap.get(c.instructor_id) ?? null) : null,
      })),
    ...enrollments
      .filter((e) => Boolean(e.enrolled_at))
      .map((e) => ({
        id: `enrollment-${e.id}`,
        action: 'Nueva inscripción',
        entity_type: 'enrollment',
        metadata: { course_id: e.course_id },
        created_at: e.enrolled_at as string,
        user: e.student_id ? (usersMap.get(e.student_id) ?? null) : null,
      })),
    ...submissions
      .filter((s) => Boolean(s.submitted_at))
      .map((s) => {
        const taskObj = Array.isArray(s.task) ? s.task[0] : s.task
        const taskTitle = (taskObj as { title?: string | null } | null)?.title
        return {
          id: `submission-${s.id}`,
          action: taskTitle ? `Tarea entregada: ${taskTitle}` : 'Tarea entregada',
          entity_type: 'submission',
          metadata: null,
          created_at: s.submitted_at as string,
          user: s.student_id ? (usersMap.get(s.student_id) ?? null) : null,
        }
      }),
  ]

  return fallbackEvents
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, safeLimit)
}

export async function getCourseActivity(courseId: string, limit = 20) {
  const { data, error } = await supabase
    .from('acad_activity_logs')
    .select(`
      id, action, metadata, created_at,
      user:user_id (full_name)
    `)
    .eq('entity_id', courseId)
    .eq('entity_type', 'course')
    .order('created_at', { ascending: false })
    .limit(limit)

  if (error) throw error
  return data
}
