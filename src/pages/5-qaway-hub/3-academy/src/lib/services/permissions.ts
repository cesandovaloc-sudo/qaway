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
  tenant_id?: string | null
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
    .select('role, permission_key, enabled, tenant_id')
    .order('role', { ascending: true })
    .order('permission_key', { ascending: true })

  if (tenantId) {
    query = query.or(`tenant_id.eq.${tenantId},tenant_id.is.null`)
  } else {
    query = query.is('tenant_id', null)
  }

  const { data, error } = await query

  if (!error) {
    const rows = (data as RolePermissionDbRow[]) || []
    if (!tenantId) {
      return rows.map(toDomain)
    }

    const merged = new Map<string, RolePermissionRow>()
    for (const row of rows) {
      if (row.tenant_id == null) {
        merged.set(`${row.role}::${row.permission_key}`, toDomain(row))
      }
    }
    for (const row of rows) {
      if (row.tenant_id === tenantId) {
        merged.set(`${row.role}::${row.permission_key}`, toDomain(row))
      }
    }
    return Array.from(merged.values()).sort(
      (a, b) => a.role.localeCompare(b.role) || a.action.localeCompare(b.action)
    )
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
 * Merges global defaults (`tenant_id IS NULL`) with tenant overrides when `tenantId` is provided.
 */
export async function getPermissionsForRole(
  role: string,
  tenantId?: string | null
): Promise<Record<string, boolean>> {
  let query = supabase
    .from('acad_role_permissions')
    .select('permission_key, enabled, tenant_id')
    .eq('role', role)

  if (tenantId) {
    query = query.or(`tenant_id.eq.${tenantId},tenant_id.is.null`)
  } else {
    query = query.is('tenant_id', null)
  }

  const { data, error } = await query

  if (!error) {
    const rows =
      (data as Pick<RolePermissionDbRow, 'permission_key' | 'enabled' | 'tenant_id'>[]) || []
    const map: Record<string, boolean> = {}
    for (const row of rows) {
      if (row.tenant_id == null) {
        map[row.permission_key] = row.enabled
      }
    }
    if (tenantId) {
      for (const row of rows) {
        if (row.tenant_id === tenantId) {
          map[row.permission_key] = row.enabled
        }
      }
    }
    return map
  }

  if (!isMissingTenantColumnError(error)) {
    throw error
  }

  const { data: fallbackData, error: fallbackError } = await supabase
    .from('acad_role_permissions')
    .select('permission_key, enabled')
    .eq('role', role)

  if (fallbackError) throw fallbackError

  const map: Record<string, boolean> = {}
  for (const row of (fallbackData as Pick<RolePermissionDbRow, 'permission_key' | 'enabled'>[]) || []) {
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
  const effectiveTenantId = tenantId ?? null

  let findQuery = supabase
    .from('acad_role_permissions')
    .select('id')
    .eq('role', role)
    .eq('permission_key', action)

  findQuery = effectiveTenantId
    ? findQuery.eq('tenant_id', effectiveTenantId)
    : findQuery.is('tenant_id', null)

  const { data: existing, error: findError } = await findQuery.maybeSingle()

  if (!findError) {
    if (existing?.id) {
      const { data: updated, error: updateError } = await supabase
        .from('acad_role_permissions')
        .update({ enabled: allowed })
        .eq('id', existing.id)
        .select('role, permission_key, enabled')
        .single()

      if (updateError) throw updateError
      return updated ? toDomain(updated as RolePermissionDbRow) : null
    }

    const { data: inserted, error: insertError } = await supabase
      .from('acad_role_permissions')
      .insert({
        role,
        permission_key: action,
        enabled: allowed,
        tenant_id: effectiveTenantId,
      })
      .select('role, permission_key, enabled')
      .single()

    if (!insertError) {
      return inserted ? toDomain(inserted as RolePermissionDbRow) : null
    }

    if ((insertError as { code?: string }).code === '23505') {
      let retryUpdate = supabase
        .from('acad_role_permissions')
        .update({ enabled: allowed })
        .eq('role', role)
        .eq('permission_key', action)

      retryUpdate = effectiveTenantId
        ? retryUpdate.eq('tenant_id', effectiveTenantId)
        : retryUpdate.is('tenant_id', null)

      const { data: retried, error: retryError } = await retryUpdate
        .select('role, permission_key, enabled')
        .single()

      if (retryError) throw retryError
      return retried ? toDomain(retried as RolePermissionDbRow) : null
    }

    throw insertError
  }

  if (!isMissingTenantColumnError(findError)) {
    throw findError
  }

  // Fallback para esquemas sin columna `tenant_id` (42703)
  const { data: fallbackExisting, error: fallbackFindError } = await supabase
    .from('acad_role_permissions')
    .select('id')
    .eq('role', role)
    .eq('permission_key', action)
    .maybeSingle()

  if (fallbackFindError) throw fallbackFindError

  if (fallbackExisting?.id) {
    const { data: updated, error: updateError } = await supabase
      .from('acad_role_permissions')
      .update({ enabled: allowed })
      .eq('id', fallbackExisting.id)
      .select('role, permission_key, enabled')
      .single()

    if (updateError) throw updateError
    return updated ? toDomain(updated as RolePermissionDbRow) : null
  }

  const { data: inserted, error: insertError } = await supabase
    .from('acad_role_permissions')
    .insert({ role, permission_key: action, enabled: allowed })
    .select('role, permission_key, enabled')
    .single()

  if (!insertError) {
    return inserted ? toDomain(inserted as RolePermissionDbRow) : null
  }

  if ((insertError as { code?: string }).code === '23505') {
    const { data: retried, error: retryError } = await supabase
      .from('acad_role_permissions')
      .update({ enabled: allowed })
      .eq('role', role)
      .eq('permission_key', action)
      .select('role, permission_key, enabled')
      .single()

    if (retryError) throw retryError
    return retried ? toDomain(retried as RolePermissionDbRow) : null
  }

  throw insertError
}
