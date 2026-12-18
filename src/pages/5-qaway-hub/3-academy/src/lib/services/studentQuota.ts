import { supabase } from '@/lib/supabase'

/**
 * Cupo de estudiantes por empresa (tenant).
 *
 * El límite se guarda en `core_tenants.features.limits.academy_students`:
 *  - ausente o vacío → 100 (cupo por defecto)
 *  - entero positivo → límite de estudiantes
 *  - 0 → sin límite
 *
 * La Edge Function `admin-provision-user` aplica el mismo cálculo del lado
 * servidor al crear o importar estudiantes; aquí solo se muestra el estado.
 */

export const DEFAULT_STUDENT_QUOTA = 100

export interface StudentQuota {
  max: number | null
  used: number
  remaining: number | null
  defaulted: boolean
}

export function resolveStudentQuotaFromFeatures(features: unknown): {
  max: number | null
  defaulted: boolean
} {
  const rawLimits =
    features && typeof features === 'object'
      ? (features as { limits?: unknown }).limits
      : null
  const limits =
    rawLimits && typeof rawLimits === 'object'
      ? (rawLimits as Record<string, unknown>)
      : {}
  const raw = limits.academy_students
  if (raw === 0 || raw === '0') return { max: null, defaulted: false }
  if (raw === null || raw === undefined || raw === '') {
    return { max: DEFAULT_STUDENT_QUOTA, defaulted: true }
  }
  const n = Number(raw)
  if (!Number.isFinite(n) || n < 0) return { max: DEFAULT_STUDENT_QUOTA, defaulted: true }
  if (n === 0) return { max: null, defaulted: false }
  return { max: Math.floor(n), defaulted: false }
}

export async function getStudentQuota(tenantId: string): Promise<StudentQuota> {
  const [tenantRes, membersRes] = await Promise.all([
    supabase.from('core_tenants').select('features').eq('id', tenantId).maybeSingle(),
    supabase
      .from('core_tenant_memberships')
      .select('id', { count: 'exact', head: true })
      .eq('tenant_id', tenantId)
      .eq('role', 'viewer')
      .eq('status', 'active'),
  ])
  if (tenantRes.error) throw tenantRes.error
  if (membersRes.error) throw membersRes.error

  const { max, defaulted } = resolveStudentQuotaFromFeatures(tenantRes.data?.features)
  const used = membersRes.count || 0
  return {
    max,
    used,
    remaining: max === null ? null : Math.max(0, max - used),
    defaulted,
  }
}

export interface StudentImportInput {
  full_name: string
  email: string
  phone?: string | null
  password?: string | null
}

export interface StudentImportCreated {
  full_name: string
  email: string
  user_id?: string | null
  provisional_password?: string | null
  status?: string
}

export interface StudentImportSkipped {
  full_name?: string
  email: string
  reason: string
}

export interface StudentImportResult {
  created: StudentImportCreated[]
  skipped: StudentImportSkipped[]
  quota: { max: number | null; used: number } | null
}

const IMPORT_CHUNK_SIZE = 40

/**
 * Importa estudiantes en lotes pequeños para no exceder el tiempo máximo de
 * una Edge Function. Cada lote valida el cupo otra vez del lado servidor.
 */
export async function importStudentsInBatches(params: {
  tenantId: string
  students: StudentImportInput[]
  onProgress?: (processed: number, total: number) => void
}): Promise<StudentImportResult> {
  const { tenantId, students, onProgress } = params
  const created: StudentImportCreated[] = []
  const skipped: StudentImportSkipped[] = []
  let quota: StudentImportResult['quota'] = null
  let processed = 0

  for (let i = 0; i < students.length; i += IMPORT_CHUNK_SIZE) {
    const chunk = students.slice(i, i + IMPORT_CHUNK_SIZE)
    const { data, error } = await supabase.functions.invoke('admin-provision-user', {
      body: { action: 'import_students', tenant_id: tenantId, students: chunk },
    })
    if (error) throw error
    if (data?.error) throw new Error(String(data.error))

    created.push(...((data?.created || []) as StudentImportCreated[]))
    skipped.push(...((data?.skipped || []) as StudentImportSkipped[]))
    if (data?.quota) quota = data.quota as { max: number | null; used: number }

    processed += chunk.length
    onProgress?.(processed, students.length)
  }

  return { created, skipped, quota }
}
