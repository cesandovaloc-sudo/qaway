import { supabase } from '@/lib/supabase'
import type { Enrollment } from '@/lib/types'
import { getQuery, invalidateQuery, tenantCacheKey } from './queryCache'
import { getScopedTenantId } from './tenantScope'

const ENROLLMENTS_TTL = 60_000

export function getEnrollments(studentId: string, tenantId?: string | null): Promise<Enrollment[]> {
  const scopedTenantId = tenantId !== undefined ? tenantId : getScopedTenantId()
  return getQuery(
    tenantCacheKey(`enrollments:${studentId}`, scopedTenantId),
    async () => {
      const { data, error } = await supabase
        .from('acad_enrollments')
        .select(`
          id, tenant_id, status, enrolled_at, completed_at,
          course:acad_courses (
            id, tenant_id, title, slug, image_url, category, level, duration, price, is_free,
            instructor:instructor_id (full_name)
          )
        `)
        .eq('student_id', studentId)
        .filter('tenant_id', scopedTenantId ? 'eq' : 'is', scopedTenantId)
        .order('enrolled_at', { ascending: false })

      if (error) throw error
      return (data as unknown as Enrollment[]) || []
    },
    ENROLLMENTS_TTL,
  )
}

export async function enrollStudent(_studentId: string, courseId: string): Promise<Enrollment> {
  // F-08: la inscripción pasa por RPC que exige curso gratis o pago completed.
  // El servidor usa auth.uid(); el studentId del cliente no es confiable.
  const { data, error } = await supabase
    .rpc('acad_enroll_after_payment', { p_course_id: courseId })
    .single()

  if (error) throw error
  // La inscripción cambia el conjunto de cursos/progreso del estudiante.
  invalidateQuery('enrollments:')
  invalidateQuery('progress')
  invalidateQuery('resources:')
  return data as unknown as Enrollment
}

export async function adminEnrollStudent(studentId: string, courseId: string): Promise<Enrollment> {
  const { data, error } = await supabase
    .rpc('acad_admin_enroll_student', { p_student_id: studentId, p_course_id: courseId })
    .single()
  if (error) throw error
  invalidateQuery('enrollments:')
  return data as unknown as Enrollment
}

export async function getEnrollment(studentId: string, courseId: string): Promise<Enrollment | null> {
  let query = supabase
    .from('acad_enrollments')
    .select('*')
    .eq('student_id', studentId)
    .eq('course_id', courseId)
  const tenantId = getScopedTenantId()
  query = tenantId ? query.eq('tenant_id', tenantId) : query.is('tenant_id', null)
  const { data, error } = await query.single()

  if (error && error.code !== 'PGRST116') throw error
  return (data as unknown as Enrollment) || null
}

export type UserAccessType = 'free' | 'enrollment' | 'subscription' | 'none' | 'unknown'

export interface UserAccessResult {
  hasAccess: boolean
  accessType: UserAccessType
}

/**
 * Resuelve de forma unificada si un estudiante tiene acceso a un curso:
 * 1. Curso 100% gratuito (is_free = true)
 * 2. Inscripción activa / compra individual en enrollments
 * 3. Suscripción activa recurrente en Supabase Central (Commerce RPC)
 *
 * Las comprobaciones 2 y 3 corren en paralelo. Si alguna falla, se devuelve
 * `accessType: 'unknown'` en vez de asumir `none`: un fallo de red no debe
 * presentarse como "no tienes acceso".
 */
export async function resolveUserCourseAccess(
  studentId: string | null | undefined,
  course: { id: string; is_free?: boolean | null } | null | undefined,
): Promise<UserAccessResult> {
  if (!course) return { hasAccess: false, accessType: 'none' }

  // 1. Curso gratuito
  if (course.is_free) {
    return { hasAccess: true, accessType: 'free' }
  }

  if (!studentId) {
    return { hasAccess: false, accessType: 'none' }
  }

  // 2 y 3 los resuelve el servidor en una sola RPC: usa auth.uid() y no
  // permite consultar el acceso de terceros.
  try {
    const { data, error } = await supabase
      .rpc('acad_resolve_course_access', { p_course_id: course.id })
      .maybeSingle()

    if (error) throw error

    const row = data as { has_access?: boolean; access_type?: UserAccessType } | null
    if (row) {
      return {
        hasAccess: Boolean(row.has_access),
        accessType: (row.access_type || 'none') as UserAccessType,
      }
    }
  } catch (err) {
    console.warn('[resolveUserCourseAccess] RPC unificada no disponible; usando respaldo', err)
  }

  // Respaldo (si la RPC aún no está desplegada): inscripción directa +
  // suscripción comercial en paralelo.
  const { checkUserSubscriptionAccess } = await import('./commerceBridge')
  const [enrollmentRes, subscriptionRes] = await Promise.allSettled([
    getEnrollment(studentId, course.id),
    checkUserSubscriptionAccess(studentId, course.id),
  ])

  if (enrollmentRes.status === 'fulfilled') {
    const enrollment = enrollmentRes.value
    if (enrollment && enrollment.status === 'active') {
      return { hasAccess: true, accessType: 'enrollment' }
    }
  }

  if (subscriptionRes.status === 'fulfilled' && subscriptionRes.value) {
    return { hasAccess: true, accessType: 'subscription' }
  }

  const enrollmentFailed = enrollmentRes.status === 'rejected'
  const subscriptionFailed = subscriptionRes.status === 'rejected'
  if (enrollmentFailed || subscriptionFailed) {
    console.warn('[resolveUserCourseAccess] No se pudo verificar el acceso por completo', {
      enrollmentFailed,
      subscriptionFailed,
    })
    return { hasAccess: false, accessType: 'unknown' }
  }

  return { hasAccess: false, accessType: 'none' }
}
