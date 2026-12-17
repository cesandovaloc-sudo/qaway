import { supabase } from '@/lib/supabase'
import type { AcademyTenant, Category } from '@/lib/types'
import { getScopedTenantId } from './tenantScope'

const _categoriesCache = new Map<string, { data: Category[]; time: number }>()
const CATEGORIES_CACHE_TTL = 10 * 60 * 1000 // 10 minutos de vigencia

function getCacheKey(tenantId: string | null, includeAllTenants = false): string {
  if (tenantId) return tenantId
  return includeAllTenants ? 'all' : 'global'
}

export function clearCategoriesCache(): void {
  _categoriesCache.clear()
}

export function getCachedCategoriesSync(): Category[] | null {
  const entry = _categoriesCache.get(getCacheKey(getScopedTenantId()))
  if (!entry) return null
  if (Date.now() - entry.time >= CATEGORIES_CACHE_TTL) return null
  return entry.data
}

export async function getActiveAcademyTenants(): Promise<AcademyTenant[]> {
  const { data: app, error: appError } = await supabase
    .from('hub_app_catalog_c')
    .select('id')
    .eq('slug', 'academia')
    .maybeSingle()

  if (appError) throw appError
  if (!app?.id) return []

  const { data, error } = await supabase
    .from('hub_tenant_app_subscriptions')
    .select('tenant:core_tenants!inner(id, name)')
    .eq('app_id', app.id)
    .eq('status', 'active')
    .limit(200)

  if (error) throw error

  const map = new Map<string, AcademyTenant>()
  for (const row of data || []) {
    const t = Array.isArray(row.tenant) ? row.tenant[0] : row.tenant
    if (t?.id && !map.has(t.id)) {
      map.set(t.id, { id: t.id, name: t.name || 'Empresa sin nombre' })
    }
  }
  return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name, 'es'))
}

export async function getCategories(
  { activeOnly = false, includeAllTenants = false }: { activeOnly?: boolean; includeAllTenants?: boolean } = {},
  forceRefresh = false,
): Promise<Category[]> {
  const tenantId = getScopedTenantId()
  const cacheKey = getCacheKey(tenantId, includeAllTenants)
  const cached = _categoriesCache.get(cacheKey)

  if (activeOnly && !forceRefresh && cached && (Date.now() - cached.time < CATEGORIES_CACHE_TTL)) {
    return cached.data
  }

  let query = supabase
    .from('acad_categories')
    .select('*')
    .order('sort_order', { ascending: true })

  if (tenantId) {
    query = query.eq('tenant_id', tenantId)
  } else if (includeAllTenants) {
    query = query.limit(500)
  } else {
    query = query.is('tenant_id', null)
  }

  if (activeOnly) query = query.eq('is_active', true)

  const { data, error } = await query
  if (error) {
    if (cached) return cached.data
    throw error
  }

  let result = (data as Category[]) || []

  if (!tenantId && includeAllTenants && result.length > 0) {
    const tenantIds = [...new Set(result.map((c) => c.tenant_id).filter((id): id is string => Boolean(id)))]
    const tenantNameMap = new Map<string, string>()

    if (tenantIds.length > 0) {
      const { data: tenantsData } = await supabase
        .from('core_tenants')
        .select('id, name')
        .in('id', tenantIds)
      for (const t of tenantsData || []) {
        tenantNameMap.set(t.id, t.name)
      }
    }

    result = result.map((cat) => ({
      ...cat,
      tenant_name: cat.tenant_id ? (tenantNameMap.get(cat.tenant_id) || 'Empresa') : 'Global',
    }))
  }

  if (activeOnly) {
    _categoriesCache.set(cacheKey, { data: result, time: Date.now() })
  }
  return result
}

export async function getCategory(slug: string, explicitTenantId?: string | null): Promise<Category | null> {
  let query = supabase
    .from('acad_categories')
    .select('*')
    .eq('slug', slug)
  const tenantId = explicitTenantId !== undefined ? explicitTenantId : getScopedTenantId()
  query = tenantId ? query.eq('tenant_id', tenantId) : query.is('tenant_id', null)
  const { data, error } = await query
    .limit(1)
    .maybeSingle()

  if (error) throw error
  return (data as Category) || null
}

export async function createCategory({
  name,
  slug,
  description = '',
  sort_order = 0,
  tenant_id,
}: {
  name: string
  slug: string
  description?: string
  sort_order?: number
  tenant_id?: string | null
}): Promise<Category> {
  const scopedTenantId = tenant_id !== undefined ? tenant_id : (getScopedTenantId() ?? null)
  const { data, error } = await supabase
    .from('acad_categories')
    .insert({ name, slug, description, sort_order, tenant_id: scopedTenantId })
    .select()
    .single()

  if (error) {
    if (error.code === '23505') {
      const existing = await getCategory(slug, scopedTenantId)
      if (existing) {
        clearCategoriesCache()
        return existing
      }
      throw new Error('Ya existe una categoría con ese nombre o slug en esta academia.')
    }
    throw error
  }
  clearCategoriesCache()
  return data as Category
}

export async function updateCategory(id: string, updates: Partial<Category>): Promise<Category> {
  const { data, error } = await supabase
    .from('acad_categories')
    .update(updates)
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  clearCategoriesCache()
  return data as Category
}

export async function deleteCategory(id: string): Promise<void> {
  const { error } = await supabase
    .from('acad_categories')
    .delete()
    .eq('id', id)

  if (error) throw error
  clearCategoriesCache()
}
