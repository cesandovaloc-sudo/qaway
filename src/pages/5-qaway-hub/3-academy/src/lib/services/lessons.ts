import { supabase } from '@/lib/supabase'
import type { CourseProgress } from '@/lib/types'
import { getQuery, tenantCacheKey } from './queryCache'
import { getScopedTenantId } from './tenantScope'

/**
 * El progreso cambia con cada latido del reproductor; se cachea muy poco
 * tiempo y se invalida explícitamente al guardar progreso (ver progressV2.ts).
 */
const PROGRESS_TTL = 20_000

interface LessonDurationRow {
  id: string
  duration: string | null
  module: { course_id: string } | { course_id: string }[] | null
}

interface ProgressRow {
  lesson_id: string
  completed: boolean | null
  seconds_watched: number | null
}

export async function getLesson(lessonId: string) {
  const { data, error } = await supabase
    .from('acad_lessons')
    .select(`
      id, title, content, video_url, duration, sort_order,
      module:module_id (id, title, course_id),
      resources:acad_resources (id, title, type, file_url, file_size)
    `)
    .eq('id', lessonId)
    .single()

  if (error) throw error
  return data
}

export async function getModuleLessons(moduleId: string) {
  const { data, error } = await supabase
    .from('acad_lessons')
    .select('id, title, duration, sort_order, status')
    .eq('module_id', moduleId)
    .eq('status', 'published')
    .order('sort_order')

  if (error) throw error
  return data
}

// NOTA: el marcado de completado se hace ahora vía el RPC
// `acad_update_lesson_progress` (ver progressV2.ts). Se eliminó el helper de
// marcado directo por no tener llamadores y evitar dos caminos de escritura.

function parseDurationToSeconds(durationStr: string | null | undefined): number {
  if (!durationStr) return 0
  const minMatch = durationStr.match(/^(\d+)\s*min/)
  if (minMatch) return parseInt(minMatch[1]) * 60
  const secMatch = durationStr.match(/^(\d+)\s*s/)
  if (secMatch) return parseInt(secMatch[1])
  return 0
}

function courseIdOf(row: LessonDurationRow): string | null {
  const mod = Array.isArray(row.module) ? row.module[0] : row.module
  return mod?.course_id ?? null
}

function emptyProgress(): CourseProgress {
  return {
    total: 0,
    completedIds: [],
    completed: 0,
    percentage: 0,
    totalSecondsWatched: 0,
    totalDurationSeconds: 0,
    minutesWatched: 0,
    totalMinutes: 0,
  }
}

/**
 * Construye el progreso por curso a partir de las lecciones publicadas y de las
 * filas de `acad_progress` del estudiante.
 *
 * Si `courseIds` es `null`, se derivan los cursos de las propias lecciones
 * (overview global). Si se pasa una lista, solo se calculan esos cursos.
 */
function buildProgress(
  lessons: LessonDurationRow[],
  progressRows: ProgressRow[],
  courseIds: string[] | null,
): Record<string, CourseProgress> {
  const progressByLesson = new Map<string, { completed: boolean; seconds_watched: number }>()
  for (const row of progressRows) {
    progressByLesson.set(row.lesson_id, {
      completed: Boolean(row.completed),
      seconds_watched: row.seconds_watched || 0,
    })
  }

  const lessonsByCourse = new Map<string, Array<{ id: string; duration: string | null }>>()
  if (courseIds) {
    for (const courseId of courseIds) lessonsByCourse.set(courseId, [])
  }

  for (const lesson of lessons) {
    const courseId = courseIdOf(lesson)
    if (!courseId) continue
    if (!lessonsByCourse.has(courseId)) {
      // En modo "solo estos cursos" ignoramos lecciones de otros cursos.
      if (courseIds) continue
      lessonsByCourse.set(courseId, [])
    }
    lessonsByCourse.get(courseId)!.push({ id: lesson.id, duration: lesson.duration })
  }

  const result: Record<string, CourseProgress> = {}
  for (const [courseId, courseLessons] of lessonsByCourse.entries()) {
    const completedIds: string[] = []
    let totalSecondsWatched = 0
    let totalDurationSeconds = 0

    for (const lesson of courseLessons) {
      totalDurationSeconds += parseDurationToSeconds(lesson.duration)
      const row = progressByLesson.get(lesson.id)
      if (!row) continue
      if (row.completed) completedIds.push(lesson.id)
      totalSecondsWatched += row.seconds_watched
    }

    result[courseId] = {
      total: courseLessons.length,
      completedIds,
      completed: completedIds.length,
      percentage:
        courseLessons.length > 0
          ? Math.round((completedIds.length / courseLessons.length) * 100)
          : 0,
      totalSecondsWatched,
      totalDurationSeconds,
      minutesWatched: Math.round(totalSecondsWatched / 60),
      totalMinutes: Math.round(totalDurationSeconds / 60),
    }
  }

  return result
}

/**
 * Progreso de un curso. Las dos consultas (lecciones y progreso) corren en
 * paralelo: antes se resolvían en secuencia porque el progreso se filtraba por
 * los IDs de lección, lo que bloqueaba el render.
 */
export function getCourseProgress(studentId: string, courseId: string): Promise<CourseProgress> {
  const tenantId = getScopedTenantId()
  return getQuery(
    tenantCacheKey(`progress:course:${studentId}:${courseId}`, tenantId),
    async () => {
      const [lessonsRes, progressRes] = await Promise.all([
        supabase
          .from('acad_lessons')
          .select(`
            id,
            duration,
            module:module_id!inner (course_id, course:course_id!inner (tenant_id))
          `)
          .eq('module.course_id', courseId)
          .filter('module.course.tenant_id', tenantId ? 'eq' : 'is', tenantId)
          .eq('status', 'published'),
        supabase
          .from('acad_progress')
          .select('lesson_id, completed, seconds_watched')
          .eq('student_id', studentId),
      ])

      if (lessonsRes.error) throw lessonsRes.error
      if (progressRes.error) throw progressRes.error

      const byCourse = buildProgress(
        (lessonsRes.data || []) as unknown as LessonDurationRow[],
        (progressRes.data || []) as unknown as ProgressRow[],
        [courseId],
      )
      return byCourse[courseId] ?? emptyProgress()
    },
    PROGRESS_TTL,
  )
}

/**
 * Progreso de varios cursos concretos (Panel, Certificados).
 */
export function getCoursesProgressBatch(
  studentId: string,
  courseIds: string[],
): Promise<Record<string, CourseProgress>> {
  if (!studentId || courseIds.length === 0) return Promise.resolve({})

  const sortedIds = [...courseIds].sort()
  const tenantId = getScopedTenantId()

  return getQuery(
    tenantCacheKey(`progress:batch:${studentId}:${sortedIds.join(',')}`, tenantId),
    async () => {
      const [lessonsRes, progressRes] = await Promise.all([
        supabase
          .from('acad_lessons')
          .select(`
            id,
            duration,
            module:module_id!inner (course_id, course:course_id!inner (tenant_id))
          `)
          .in('module.course_id', sortedIds)
          .eq('status', 'published')
          .filter('module.course.tenant_id', tenantId ? 'eq' : 'is', tenantId),
        supabase
          .from('acad_progress')
          .select('lesson_id, completed, seconds_watched')
          .eq('student_id', studentId),
      ])

      if (lessonsRes.error) throw lessonsRes.error
      if (progressRes.error) throw progressRes.error

      return buildProgress(
        (lessonsRes.data || []) as unknown as LessonDurationRow[],
        (progressRes.data || []) as unknown as ProgressRow[],
        sortedIds,
      )
    },
    PROGRESS_TTL,
  )
}

/**
 * Progreso de todos los cursos con lecciones publicadas del estudiante.
 *
 * Permite que Panel y Certificados resuelvan progreso en paralelo con las
 * inscripciones, sin esperar a conocer los IDs de curso.
 */
export function getStudentProgressOverview(
  studentId: string,
): Promise<Record<string, CourseProgress>> {
  if (!studentId) return Promise.resolve({})

  const tenantId = getScopedTenantId()

  return getQuery(
    tenantCacheKey(`progress:overview:${studentId}`, tenantId),
    async () => {
      const [lessonsRes, progressRes] = await Promise.all([
        supabase
          .from('acad_lessons')
          .select(`
            id,
            duration,
            module:module_id!inner (course_id, course:course_id!inner (tenant_id))
          `)
          .eq('status', 'published')
          .filter('module.course.tenant_id', tenantId ? 'eq' : 'is', tenantId),
        supabase
          .from('acad_progress')
          .select('lesson_id, completed, seconds_watched')
          .eq('student_id', studentId),
      ])

      if (lessonsRes.error) throw lessonsRes.error
      if (progressRes.error) throw progressRes.error

      return buildProgress(
        (lessonsRes.data || []) as unknown as LessonDurationRow[],
        (progressRes.data || []) as unknown as ProgressRow[],
        null,
      )
    },
    PROGRESS_TTL,
  )
}
