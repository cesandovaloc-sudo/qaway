import type { PostgrestSingleResponse } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'
import type { AcademyTenant } from '@/lib/types'
import { consultaCacheada } from '../../../../../../router/sessionCache'

export interface CachedCoreUser {
  id: string
  email?: string | null
  full_name?: string | null
  avatar_url?: string | null
  phone?: string | null
  role?: string | null
  is_platform_admin?: boolean | null
  tenant_id?: string | null
}

export interface CachedTenantMembership {
  tenant_id: string
  role?: string | null
  status?: string | null
  is_default?: boolean | null
  tenant?: AcademyTenant | AcademyTenant[] | null
}

export function getCachedCoreUser(
  userId: string
): Promise<PostgrestSingleResponse<CachedCoreUser | null>> {
  return consultaCacheada(`acad_core_user:${userId}`, async () =>
    supabase
      .from('core_users')
      .select('id, email, full_name, avatar_url, phone, role, is_platform_admin, tenant_id')
      .eq('id', userId)
      .maybeSingle()
      .overrideTypes<CachedCoreUser, { merge: false }>()
  )
}

export function getCachedMemberships(
  userId: string
): Promise<PostgrestSingleResponse<CachedTenantMembership[]>> {
  return consultaCacheada(`acad_memberships:${userId}`, async () =>
    supabase
      .from('core_tenant_memberships')
      .select('tenant_id, role, status, is_default, tenant:tenant_id(id, name)')
      .eq('user_id', userId)
      .eq('status', 'active')
      .order('is_default', { ascending: false })
      .overrideTypes<CachedTenantMembership[], { merge: false }>()
  )
}
