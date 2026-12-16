import { supabase } from '@/lib/supabase'

export interface RolePermissionRow {
  role: string
  action: string
  allowed: boolean
}

// La tabla `acad_role_permissions` guarda `permission_key` / `enabled`.
// El dominio de la UI sigue hablando de `action` / `allowed`, así que la
// traducción vive únicamente en este servicio.
interface RolePermissionDbRow {
  role: string
  permission_key: string
  enabled: boolean
}

function toDomain(row: RolePermissionDbRow): RolePermissionRow {
  return { role: row.role, action: row.permission_key, allowed: row.enabled }
}

function isMissingTenantColumnError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false
  const err = error as { code?: string; message?: string }
  return err.code === '42703' || (Boolean(err.message) && /column .*tenant_id.* does not exist/i.test(err.message || ''))
}

/**
 * Fetch all role permissions.
 * Returns an array of { role, action, allowed } objects.
 * Uses `tenant_id` when available in DB; falls back to global schema on 42703.
 */
export async function getRolePermissions(tenantId?: string | null): Promise<RolePermissionRow[]> {
  let query = supabase
    .from('acad_role_permissions')
    .select('role, permission_key, enabled')
    .order('role', { ascending: true })
    .order('permission_key', { ascending: true })

  if (tenantId) {
    query = query.eq('tenant_id', tenantId)
  } else {
    query = query.is('tenant_id', null)
  }

  const { data, error } = await query

  if (!error) {
    return ((data as RolePermissionDbRow[]) || []).map(toDomain)
  }

  if (!isMissingTenantColumnError(error)) {
    throw error
  }

  const { data: fallbackData, error: fallbackError } = await supabase
    .from('acad_role_permissions')
    .select('role, permission_key, enabled')
    .order('role', { ascending: true })
    .order('permission_key', { ascending: true })

  if (fallbackError) throw fallbackError
  return ((fallbackData as RolePermissionDbRow[]) || []).map(toDomain)
}

/**
 * Fetch permissions for a specific role.
 * Returns an object mapping action → allowed.
 */
export async function getPermissionsForRole(role: string): Promise<Record<string, boolean>> {
  const { data, error } = await supabase
    .from('acad_role_permissions')
    .select('permission_key, enabled')
    .eq('role', role)

  if (error) throw error

  const map: Record<string, boolean> = {}
  for (const row of (data as Pick<RolePermissionDbRow, 'permission_key' | 'enabled'>[]) || []) {
    map[row.permission_key] = row.enabled
  }
  return map
}

/**
 * Check if a role has a specific permission.
 */
export async function hasPermission(role: string, action: string): Promise<boolean> {
  const { data, error } = await supabase
    .from('acad_role_permissions')
    .select('enabled')
    .eq('role', role)
    .eq('permission_key', action)
    .single()

  if (error && error.code !== 'PGRST116') throw error
  return data?.enabled || false
}

/**
 * Update a permission for a role.
 * Uses `tenant_id` when provided and available in DB; falls back to global schema on 42703.
 */
export async function updatePermission(
  role: string,
  action: string,
  allowed: boolean,
  tenantId?: string | null
): Promise<RolePermissionRow | null> {
  if (tenantId) {
    const { data, error } = await supabase
      .from('acad_role_permissions')
      .upsert(
        { role, permission_key: action, enabled: allowed, tenant_id: tenantId },
        { onConflict: 'tenant_id,role,permission_key' }
      )
      .select('role, permission_key, enabled')
      .single()

    if (!error) {
      return data ? toDomain(data as RolePermissionDbRow) : null
    }
    if (!isMissingTenantColumnError(error)) {
      throw error
    }
  }

  const { data, error } = await supabase
    .from('acad_role_permissions')
    .upsert(
      { role, permission_key: action, enabled: allowed },
      { onConflict: 'role,permission_key' }
    )
    .select('role, permission_key, enabled')
    .single()

  if (error) throw error
  return data ? toDomain(data as RolePermissionDbRow) : null
}
