export function getScopedTenantId(): string | null {
  try {
    const raw = sessionStorage.getItem('qaway.scopedTenant')
    return raw ? (JSON.parse(raw) as { id?: string }).id ?? null : null
  } catch { return null }
}
