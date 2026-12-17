import { supabase } from '@/lib/supabase'
import type { Category } from '@/lib/types'
import { getScopedTenantId } from './tenantScope'

const _categoriesCache = new Map<string, { data: Category[]; time: number }>()
const CATEGORIES_CACHE_TTL = 10 * 60 * 1000 // 10 minutos de vigencia

function getCacheKey(tenantId: string | null): string {
  return tenantId ?? 'global'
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

export async function getCategories({ activeOnly = false } = {}, forceRefresh = false): Promise<Category[]> {
  const tenantId = getScopedTenantId()
  const cacheKey = getCacheKey(tenantId)
  const cached = _categoriesCache.get(cacheKey)

  if (activeOnly && !forceRefresh && cached && (Date.now() - cached.time < CATEGORIES_CACHE_TTL)) {
    return cached.data
  }

  let query = supabase
    .from('acad_categories')
    .select('*')
    .order('sort_order', { ascending: true })

  // Aislamiento estricto por empresa: cada empresa ve y gestiona únicamente sus propias categorías
  query = tenantId ? query.eq('tenant_id', tenantId) : query.is('tenant_id', null)

  if (activeOnly) query = query.eq('is_active', true)

  const { data, error } = await query
  if (error) {
    if (cached) return cached.data
    throw error
  }
  const result = (data as Category[]) || []
  if (activeOnly) {
    _categoriesCache.set(cacheKey, { data: result, time: Date.now() })
  }
  return result
}

export async function getCategory(slug: string): Promise<Category | null> {
  let query = supabase
    .from('acad_categories')
    .select('*')
    .eq('slug', slug)
  const tenantId = getScopedTenantId()
  // Aislamiento estricto por empresa: cada empresa ve y gestiona únicamente sus propias categorías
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
  const scopedTenantId = tenant_id !== undefined ? tenant_id : getScopedTenantId()
  const { data, error } = await supabase
    .from('acad_categories')
    .insert({ name, slug, description, sort_order, tenant_id: scopedTenantId ?? null })
    .select()
    .single()

  if (error) {
    if (error.code === '23505') {
      const existing = await getCategory(slug)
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
