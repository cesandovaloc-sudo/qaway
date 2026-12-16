import { supabase } from '@/lib/supabase'
import type { Category } from '@/lib/types'
import { getScopedTenantId } from './tenantScope'

let _cachedCategories: Category[] | null = null
let _categoriesCacheTime = 0
const CATEGORIES_CACHE_TTL = 10 * 60 * 1000 // 10 minutos de vigencia

export function getCachedCategoriesSync(): Category[] | null {
  return _cachedCategories
}

export async function getCategories({ activeOnly = false } = {}, forceRefresh = false): Promise<Category[]> {
  if (activeOnly && !forceRefresh && _cachedCategories && (Date.now() - _categoriesCacheTime < CATEGORIES_CACHE_TTL)) {
    return _cachedCategories
  }

  let query = supabase
    .from('acad_categories')
    .select('*')
    .order('sort_order', { ascending: true })

  const tenantId = getScopedTenantId()
  query = tenantId ? query.eq('tenant_id', tenantId) : query.is('tenant_id', null)

  if (activeOnly) query = query.eq('is_active', true)

  const { data, error } = await query
  if (error) {
    if (_cachedCategories) return _cachedCategories
    throw error
  }
  const result = (data as Category[]) || []
  if (activeOnly) {
    _cachedCategories = result
    _categoriesCacheTime = Date.now()
  }
  return result
}

export async function getCategory(slug: string): Promise<Category | null> {
  let query = supabase
    .from('acad_categories')
    .select('*')
    .eq('slug', slug)
  const tenantId = getScopedTenantId()
  query = tenantId ? query.eq('tenant_id', tenantId) : query.is('tenant_id', null)
  const { data, error } = await query.single()

  if (error && error.code !== 'PGRST116') throw error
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
        _cachedCategories = null
        return existing
      }
      throw new Error('Ya existe una categoría con ese nombre o slug en esta academia.')
    }
    throw error
  }
  _cachedCategories = null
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
  _cachedCategories = null
  return data as Category
}

export async function deleteCategory(id: string): Promise<void> {
  const { error } = await supabase
    .from('acad_categories')
    .delete()
    .eq('id', id)

  if (error) throw error
  _cachedCategories = null
}
