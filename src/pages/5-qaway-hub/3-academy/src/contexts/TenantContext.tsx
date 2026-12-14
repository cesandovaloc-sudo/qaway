import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { supabase } from '@/lib/supabase'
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

  useEffect(() => {
    setScopedTenantId(tenant?.id ?? null)
  }, [tenant?.id])

  useEffect(() => {
    if (!user) { setTenant(null); setLoading(false); return }
    if (isPlatformAdmin) {
      const update = () => { setTenant(readScopedTenant()); clearQueryCache() }
      update(); setLoading(false); window.addEventListener('qaway:tenant-changed', update)
      return () => window.removeEventListener('qaway:tenant-changed', update)
    }
    let cancelled = false; setLoading(true)
    Promise.all([
      supabase.from('core_users').select('tenant_id').eq('id', user.id).maybeSingle(),
      supabase.from('core_tenant_memberships').select('tenant_id, tenant:tenant_id(id, name)').eq('user_id', user.id).eq('status', 'active').order('is_default', { ascending: false }),
    ]).then(([userResult, membershipsResult]) => {
      if (cancelled) return
      const row = membershipsResult.data?.[0] as { tenant_id?: string; tenant?: AcademyTenant | AcademyTenant[] | null } | undefined
      const nested = Array.isArray(row?.tenant) ? row?.tenant[0] : row?.tenant
      const id = userResult.data?.tenant_id ?? row?.tenant_id ?? null
      setTenant(id ? (nested ?? { id, name: 'Empresa' }) : null)
    }).finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [user?.id, isPlatformAdmin])

  const value = useMemo(() => ({ tenant, tenantId: tenant?.id ?? null, isPlatformAdmin, loading }), [tenant, isPlatformAdmin, loading])
  return <TenantContext.Provider value={value}>{children}</TenantContext.Provider>
}
export function useTenant() { const value = useContext(TenantContext); if (!value) throw new Error('useTenant debe usarse dentro de TenantProvider'); return value }
