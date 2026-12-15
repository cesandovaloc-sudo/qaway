import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { getCachedCoreUser, getCachedMemberships } from '@/lib/services/coreAccessCache'
import { clearQueryCache } from '@/lib/services/queryCache'
import { useAuth } from './AuthContext'
import type { AcademyTenant } from '@/lib/types'
import { setScopedTenantId } from '@/lib/services/tenantScope'

interface TenantContextValue {
  tenant: AcademyTenant | null
  tenantId: string | null
  isPlatformAdmin: boolean
  loading: boolean
}
const TenantContext = createContext<TenantContextValue | null>(null)
const STORAGE_KEY = 'qaway.scopedTenant'

function readScopedTenant(): AcademyTenant | null {
  try { const raw = sessionStorage.getItem(STORAGE_KEY); return raw ? JSON.parse(raw) as AcademyTenant : null } catch { return null }
}

export function TenantProvider({ children }: { children: ReactNode }) {
  const { user, isPlatformAdmin } = useAuth()
  const [tenant, setTenant] = useState<AcademyTenant | null>(isPlatformAdmin ? readScopedTenant() : null)
  const [loading, setLoading] = useState(Boolean(user) && !isPlatformAdmin)
  const [resolvedUserKey, setResolvedUserKey] = useState<string | null>(null)

  useEffect(() => {
    setScopedTenantId(tenant?.id ?? null)
  }, [tenant?.id])

  useEffect(() => {
    if (!user) {
      setTenant(null)
      setResolvedUserKey(null)
      setLoading(false)
      return
    }
    if (isPlatformAdmin) {
      const handleTenantChanged = () => {
        setTenant(readScopedTenant())
        clearQueryCache()
      }
      setTenant(readScopedTenant())
      setResolvedUserKey(`${user.id}:true`)
      setLoading(false)
      window.addEventListener('qaway:tenant-changed', handleTenantChanged)
      return () => window.removeEventListener('qaway:tenant-changed', handleTenantChanged)
    }
    let cancelled = false
    const targetKey = `${user.id}:false`
    setLoading(true)
    Promise.all([
      getCachedCoreUser(user.id),
      getCachedMemberships(user.id),
    ])
      .then(([userResult, membershipsResult]) => {
        if (cancelled) return
        const row = membershipsResult.data?.[0]
        const nested = Array.isArray(row?.tenant) ? row?.tenant[0] : row?.tenant
        const id = userResult.data?.tenant_id ?? row?.tenant_id ?? null
        setTenant(id ? (nested ?? { id, name: 'Empresa' }) : null)
      })
      .catch((error) => {
        if (cancelled) return
        console.error('No se pudo resolver el tenant en Academy:', error)
        setTenant(null)
      })
      .finally(() => {
        if (!cancelled) {
          setResolvedUserKey(targetKey)
          setLoading(false)
        }
      })
    return () => { cancelled = true }
  }, [user?.id, isPlatformAdmin])

  const effectiveLoading =
    loading || (user ? !isPlatformAdmin && resolvedUserKey !== `${user.id}:false` : false)

  const value = useMemo(
    () => ({ tenant, tenantId: tenant?.id ?? null, isPlatformAdmin, loading: effectiveLoading }),
    [tenant, isPlatformAdmin, effectiveLoading]
  )
  return <TenantContext.Provider value={value}>{children}</TenantContext.Provider>
}
export function useTenant() { const value = useContext(TenantContext); if (!value) throw new Error('useTenant debe usarse dentro de TenantProvider'); return value }
