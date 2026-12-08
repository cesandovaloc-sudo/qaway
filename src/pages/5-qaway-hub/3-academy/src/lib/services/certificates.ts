import { supabase } from '@/lib/supabase'
import type { Certificate } from '@/lib/types'
import { getQuery, invalidateQuery } from './queryCache'

const CERTIFICATES_TTL = 60_000

export function getCertificates(studentId: string): Promise<Certificate[]> {
  return getQuery(
    `certificates:${studentId}`,
    async () => {
      const { data, error } = await supabase
        .from('acad_certificates')
        .select(`
          id, certificate_url, issued_at,
          course:acad_courses (id, title, slug, duration, instructor:instructor_id (full_name))
        `)
        .eq('student_id', studentId)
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
    .insert({ student_id: studentId, course_id: courseId })
    .select()
    .single()

  if (error) throw error
  invalidateQuery('certificates:')
  return data as unknown as Certificate
}

export async function verifyCertificate(certificateId: string): Promise<Certificate | null> {
  const { data, error } = await supabase
    .from('acad_certificates')
    .select(`
      id, issued_at,
      student:student_id (full_name),
      course:acad_courses (title, duration)
    `)
    .eq('id', certificateId)
    .single()

  if (error) throw error
  return (data as unknown as Certificate) || null
}
