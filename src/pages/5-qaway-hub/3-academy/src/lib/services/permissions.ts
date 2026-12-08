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

/**
 * Fetch all role permissions.
 * Returns an array of { role, action, allowed } objects.
 */
export async function getRolePermissions(): Promise<RolePermissionRow[]> {
  const { data, error } = await supabase
    .from('acad_role_permissions')
    .select('role, permission_key, enabled')
    .order('role', { ascending: true })
    .order('permission_key', { ascending: true })

  if (error) throw error
  return ((data as RolePermissionDbRow[]) || []).map(toDomain)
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
 */
export async function updatePermission(role: string, action: string, allowed: boolean): Promise<RolePermissionRow | null> {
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
