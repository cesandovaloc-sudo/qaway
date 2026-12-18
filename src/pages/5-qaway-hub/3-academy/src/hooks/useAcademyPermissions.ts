import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { useTenant } from '@/contexts/TenantContext'
import { isSuperAdmin } from '../../../../../config/auth'
import { getPermissionsForRole } from '@/lib/services/permissions'
import { consultaCacheada } from '../../../../../router/sessionCache'

export const ACADEMY_PERMISSION_KEYS = [
  'view_courses',
  'create_courses',
  'edit_courses',
  'manage_pricing',
  'publish_courses',
  'archive_courses',
  'manage_users',
  'view_reports',
  'manage_roles',
] as const

export type AcademyPermissionKey = (typeof ACADEMY_PERMISSION_KEYS)[number]

export interface AcademyPermissionsState {
  role: string
  isSuperAdmin: boolean
  isAdmin: boolean
  permissions: Record<string, boolean> | null
  loading: boolean
  can: (action: string) => boolean
}

/**
 * Capa real de permisos de Academy.
 *
 * - Admin de plataforma / super admin: todas las llaves en true.
 * - Otros roles: lectura de `acad_role_permissions` cacheada por rol.
 * - Fail-closed: si falla la lectura en roles no admin, solo `view_courses`.
 */
export function useAcademyPermissions(): AcademyPermissionsState {
  const { user, profile } = useAuth()
  const { tenantId } = useTenant()
  const role = profile?.role || 'student'
  const superAdmin = Boolean(user?.email && isSuperAdmin(user.email))
  const isAdmin = superAdmin || role === 'admin'

  const [permissions, setPermissions] = useState<Record<string, boolean> | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    setLoading(true)

    if (isAdmin) {
      const all: Record<string, boolean> = {}
      ACADEMY_PERMISSION_KEYS.forEach((k) => {
        all[k] = true
      })
      setPermissions(all)
      setLoading(false)
      return () => {
        active = false
      }
    }

    const cacheKey = `acad_perms:${tenantId || 'global'}:${role}`
    consultaCacheada(cacheKey, () => getPermissionsForRole(role, tenantId))
      .then((res) => {
        if (!active) return
        setPermissions((res as Record<string, boolean>) || {})
      })
      .catch(() => {
        if (!active) return
        // Fail-closed: solo lectura de cursos.
        setPermissions({ view_courses: true })
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [role, isAdmin, tenantId])

  const can = useCallback(
    (action: string): boolean => {
      if (isAdmin) return true
      if (!permissions) return false
      return Boolean(permissions[action])
    },
    [isAdmin, permissions]
  )

  return {
    role,
    isSuperAdmin: superAdmin,
    isAdmin,
    permissions,
    loading,
    can,
  }
}