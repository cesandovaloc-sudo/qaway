let activeTenantId: string | null = null

export function setScopedTenantId(tenantId: string | null): void {
  activeTenantId = tenantId
}

export function getScopedTenantId(): string | null {
  if (activeTenantId) return activeTenantId
  try {
    const raw = sessionStorage.getItem('qaway.scopedTenant')
    return raw ? (JSON.parse(raw) as { id?: string }).id ?? null : null
  } catch { return null }
}
