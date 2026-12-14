import { supabase } from '@/lib/supabase'
import type { Certificate } from '@/lib/types'
import { getQuery, invalidateQuery, tenantCacheKey } from './queryCache'
import { getScopedTenantId } from './tenantScope'

const CERTIFICATES_TTL = 60_000

export function getCertificates(studentId: string): Promise<Certificate[]> {
  return getQuery(
    tenantCacheKey(`certificates:${studentId}`, getScopedTenantId()),
    async () => {
      const { data, error } = await supabase
        .from('acad_certificates')
        .select(`
          id, tenant_id, certificate_url, issued_at,
          course:acad_courses (id, tenant_id, title, slug, duration, instructor:instructor_id (full_name))
        `)
        .eq('student_id', studentId)
        .filter('tenant_id', getScopedTenantId() ? 'eq' : 'is', getScopedTenantId())
        .order('issued_at', { ascending: false })

      if (error) throw error
      return (data as unknown as Certificate[]) || []
    },
    CERTIFICATES_TTL,
  )
}

export async function issueCertificate(studentId: string, courseId: string): Promise<Certificate> {
  const { data, error } = await supabase
    .from('acad_certificates')
    .insert({ student_id: studentId, course_id: courseId, tenant_id: getScopedTenantId() })
    .select()
    .single()

  if (error) throw error
  invalidateQuery('certificates:')
  return data as unknown as Certificate
}

export interface PublicCertificateVerification {
  valid: boolean
  code?: string | null
  student_name?: string | null
  course_title?: string | null
  course_duration?: string | null
  instructor_name?: string | null
  issued_at?: string | null
}

/**
 * Verificación pública por código (`QWY-XXXXXXXX`).
 * La RPC solo devuelve datos del certificado, sin email ni IDs internos.
 */
export async function verifyCertificate(code: string): Promise<PublicCertificateVerification> {
  const { data, error } = await supabase
    .rpc('acad_verify_certificate', { p_code: code })
    .maybeSingle()

  if (error) throw error
  return (data as unknown as PublicCertificateVerification) || { valid: false }
}
