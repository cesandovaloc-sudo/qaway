import { useEffect, useState, type ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { Loader2, Shield } from 'lucide-react'
import { supabase } from '@/config/supabase'
import { useAuth } from '@/context/AuthContext'
import { WorkspaceShell } from '@/shared/shell'

export type PlanFeature =
  | 'products'
  | 'inventory'
  | 'movements'
  | 'inv_price_lists'
  | 'packages'
  | 'promotions'
  | 'customers'
  | 'inv_quotations'
  | 'assisted_capture'

export default function RequirePlanFeature({ feature, children }: {
  feature: PlanFeature
  children: ReactNode
}) {
  const { session, profile, loading } = useAuth()
  const location = useLocation()
  const [allowed, setAllowed] = useState<boolean | null>(null)

  const isPlatformAdmin = Boolean(
    profile?.is_platform_admin === true ||
    (profile?.role === 'admin' && !profile?.tenant_id)
  )

  useEffect(() => {
    let alive = true
    setAllowed(null)
    if (!session) return () => { alive = false }

    if (isPlatformAdmin) {
      setAllowed(true)
      return () => { alive = false }
    }

    supabase.rpc('user_can_use_feature', {
      p_app_slug: 'inventario',
      p_feature_key: feature,
    }).then(async ({ data, error }) => {
      if (!error && data === true) {
        if (alive) setAllowed(true)
        return
      }

      // Auto-reparación resiliente: si la empresa tiene suscripción activa en inventario
      // pero el usuario no tenía el rol asignado en user_app_roles tras el registro/aprobación.
      const currentTenantId = profile?.tenant_id
      if (currentTenantId && session?.user?.id) {
        try {
          const { data: appRow } = await supabase
            .from('hub_app_catalog_c')
            .select('id')
            .eq('slug', 'inventario')
            .maybeSingle()

          if (appRow?.id) {
            const { data: subRow } = await supabase
              .from('hub_tenant_app_subscriptions')
              .select('id, status')
              .eq('tenant_id', currentTenantId)
              .eq('app_id', appRow.id)
              .maybeSingle()

            if (subRow && (subRow.status === 'active' || subRow.status === 'trialing')) {
              await supabase.from('core_user_app_roles').upsert({
                user_id: session.user.id,
                tenant_id: currentTenantId,
                app_id: appRow.id,
                role: 'admin',
              }, { onConflict: 'user_id,tenant_id,app_id' })

              const retry = await supabase.rpc('user_can_use_feature', {
                p_app_slug: 'inventario',
                p_feature_key: feature,
              })

              if (alive && !retry.error && retry.data === true) {
                setAllowed(true)
                return
              }
            }
          }
        } catch (_) {}
      }

      if (alive) setAllowed(false)
    })

    return () => { alive = false }
  }, [feature, session, isPlatformAdmin, profile?.tenant_id])

  if (loading || (session && allowed === null)) {
    return <div className="min-h-[50vh] flex items-center justify-center"><Loader2 className="w-8 h-8 text-brand animate-spin" /></div>
  }

  if (!session) {
    const redirect = encodeURIComponent(location.pathname + location.search)
    return <Navigate to={`/login?redirect=${redirect}`} replace />
  }

  if (!allowed) {
    return (
      <WorkspaceShell capsule={false}>
        <div className="flex-1 flex items-center justify-center p-6">
          <div className="w-full max-w-md border border-zinc-200/90 rounded-2xl bg-white p-8 sm:p-10 text-center shadow-xs">
            <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-zinc-100 text-zinc-700 border border-zinc-200/60 mb-5">
              <Shield size={24} strokeWidth={1.8} />
            </div>
            <h2 className="text-base sm:text-lg font-bold text-zinc-900 tracking-tight">
              Funcionalidad no incluida en tu plan
            </h2>
            <p className="mt-2 text-sm text-zinc-500 leading-relaxed max-w-sm mx-auto">
              Tu plan actual no tiene habilitado este módulo. Solicita a tu administrador actualizar la suscripción para acceder.
            </p>
          </div>
        </div>
      </WorkspaceShell>
    )
  }

  return <>{children}</>
}
