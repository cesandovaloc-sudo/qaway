// Invita personal por correo (Supabase Auth nativo). Solo admins.
// Flujo: upsert user_invites → inviteUserByEmail → trigger vincula a marca+rol+apps.
// Manejo de errores: estados estructurados + mensajes humanos; detalle técnico solo en logs.
// 2026-09-21.
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const ROLES = ['admin', 'editor', 'viewer', 'guest']

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
}

serve(async (req: Request) => {
  try {
    if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

    const url = Deno.env.get('SUPABASE_URL') || ''
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || ''
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY') || ''
    const siteUrl = Deno.env.get('PUBLIC_SITE_URL') || ''
    if (!url || !serviceKey || !anonKey || !siteUrl) return json({ error: 'No se pudo enviar la invitación. Intenta nuevamente.' })

    if (req.method !== 'POST') return json({ error: 'No se pudo enviar la invitación. Intenta nuevamente.' })

    const callerClient = createClient(url, anonKey, {
      global: { headers: { Authorization: req.headers.get('Authorization') || '' } },
    })
    const { data: { user: caller } } = await callerClient.auth.getUser()
    if (!caller) return json({ error: 'Tu sesión expiró. Vuelve a iniciar sesión.' })

    const admin = createClient(url, serviceKey)
    const { data: callerRow } = await admin.from('core_users').select('role, tenant_id, is_platform_admin').eq('id', caller.id).single()
    if (!callerRow) return json({ error: 'Tu perfil no está asociado a una empresa.' })
    // Plataforma global vs admin de marca (ver migración platform_vs_brand_admin).
    const isGlobalAdmin = callerRow.role === 'admin' && callerRow.is_platform_admin === true
    const isBrandAdmin = callerRow.role === 'admin' && callerRow.tenant_id !== null
    if (!isGlobalAdmin && !isBrandAdmin) return json({ error: 'No tienes permisos para realizar esta acción.' })

    const { email, tenant_id, role = 'viewer', app_slugs = [], sede_id = null, unidad_id = null, area_id = null, full_name = null, last_name = null } = await req.json()
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email))) return json({ error: 'Introduce un correo válido.' })
    if (!ROLES.includes(role)) return json({ error: 'Rol inválido.' })
    // Solo el global puede crear otros admin; el de marca invita viewer/editor/guest en SU marca.
    if (!isGlobalAdmin && (role === 'admin' || tenant_id !== callerRow.tenant_id)) {
      return json({ error: 'No tienes permisos para realizar esta acción.' })
    }

    const { data: tenant } = await admin.from('core_tenants').select('id, status').eq('id', tenant_id).single()
    // Marca operativa: activa o en arranque (modo prueba; el onboarding activa, y
    // un draft que vota invitar ya pasó registro). Fail-closed para lo demás.
    if (!tenant || !['active', 'draft'].includes(tenant.status)) return json({ error: 'La empresa destino no es válida.' })

    const rawSedeId = sede_id ?? unidad_id ?? null
    let validSedeId: string | null = null
    if (rawSedeId !== null && rawSedeId !== undefined && String(rawSedeId).trim() !== '') {
      const { data: sedeRow } = await admin
        .from('gp_sedes')
        .select('id')
        .eq('id', String(rawSedeId).trim())
        .eq('empresa_id', String(tenant_id))
        .eq('is_deleted', false)
        .maybeSingle()
      if (!sedeRow) return json({ error: 'El área seleccionada no pertenece a tu empresa.' })
      validSedeId = sedeRow.id
    }

    // Validar area_id contra gp_areas (si viene) para no persistir IDs inválidos
    let validAreaId: string | null = null
    if (area_id !== null && area_id !== undefined && String(area_id).trim() !== '') {
      const { data: areaRow } = await admin
        .from('gp_areas')
        .select('id')
        .eq('id', String(area_id).trim())
        .eq('empresa_id', String(tenant_id))
        .maybeSingle()
      if (!areaRow) return json({ error: 'El área seleccionada no pertenece a tu empresa.' })
      validAreaId = areaRow.id
    }

    const { data: apps } = await admin.from('hub_app_catalog_c').select('slug').in('slug', app_slugs)
    const validSlugs = (apps || []).map((a: { slug: string }) => a.slug)
    if (!validSlugs.length) return json({ error: 'Selecciona al menos una aplicación válida.' })

    const inviteEmail = String(email).toLowerCase()

    const { error: invErr } = await admin.from('core_user_invites').upsert(
      { email: inviteEmail, tenant_id, role, app_slugs: validSlugs, sede_id: validSedeId, area_id: validAreaId, expires_at: new Date(Date.now() + 7 * 864e5).toISOString(), accepted_at: null, created_by: caller.id },
      { onConflict: 'email,tenant_id' },
    )
    if (invErr) return json({ error: 'No se pudo enviar la invitación. Intenta nuevamente.' })

    const inviteData: Record<string, string> = {}
    if (typeof full_name === 'string' && full_name.trim()) inviteData.full_name = full_name.trim()
    if (typeof last_name === 'string' && last_name.trim()) inviteData.last_name = last_name.trim()

    const { error: mailErr } = await admin.auth.admin.inviteUserByEmail(inviteEmail, {
      redirectTo: `${siteUrl}/login`,
      ...(Object.keys(inviteData).length > 0 ? { data: inviteData } : {}),
    })

    if (mailErr) {
      // Clasificación por código estructurado (email_exists / user_already_exists) con respaldo
      // sobre el texto para versiones del SDK sin código.
      const code = mailErr.code || ''
      const detail = `${mailErr.message || ''} ${mailErr.status ?? ''}`.toLowerCase()
      const alreadyExists = code === 'email_exists'
        || code === 'user_already_exists'
        || detail.includes('already registered')
        || detail.includes('already exists')
        || detail.includes('user_already_exists')
        || detail.includes('email_exists')
        || detail.includes('email taken')
        || detail.includes('duplicate')

      if (alreadyExists) {
        // Identidad ya existe en Qaway: no duplicar cuenta. Agregar membresía al tenant.
        await admin.from('core_user_invites').delete().eq('email', inviteEmail).eq('tenant_id', tenant_id)

        const { data: existingUser } = await admin.from('core_users').select('id, tenant_id').eq('email', inviteEmail).maybeSingle()
        if (existingUser) {
          const { data: membershipRow } = await admin
            .from('core_tenant_memberships')
            .select('id, status')
            .eq('user_id', existingUser.id)
            .eq('tenant_id', tenant_id)
            .maybeSingle()

          const alreadyMember = membershipRow?.status === 'active'
          if (alreadyMember) {
            if (validSedeId) {
              await admin.from('gp_sede_miembros').upsert(
                { empresa_id: tenant_id, sede_id: validSedeId, area_id: validAreaId, user_id: existingUser.id, is_primary: true, status: 'active' },
                { onConflict: 'sede_id,user_id' },
              )
            }
            return json({ status: 'already_member' })
          }

          // Bloquear invitación si la cuenta pertenece a otra empresa (aislamiento estricto por tenant)
          const { data: otherMembership } = await admin
            .from('core_tenant_memberships')
            .select('id')
            .eq('user_id', existingUser.id)
            .neq('tenant_id', tenant_id)
            .in('status', ['active', 'invited'])
            .limit(1)
            .maybeSingle()

          const belongsToOtherTenant = Boolean(
            (existingUser.tenant_id && existingUser.tenant_id !== tenant_id) || otherMembership,
          )
          if (belongsToOtherTenant) {
            return json({
              ok: false,
              status: 'belongs_to_other_tenant',
              error: 'Este correo ya está registrado en otra empresa de Qaway Hub. Por seguridad, solicita que use otro correo.',
            })
          }

          // Invitación pendiente hasta que el usuario acepte desde su cuenta Qaway
          await admin.from('core_tenant_memberships').upsert(
            { user_id: existingUser.id, tenant_id, role, status: 'invited', is_default: false, invited_by: caller.id, updated_at: new Date().toISOString() },
            { onConflict: 'user_id,tenant_id' },
          )

          // Compatibilidad legacy: solo fijar users.tenant_id si no tiene uno
          if (!existingUser.tenant_id) {
            await admin.from('core_users').update({ tenant_id, role }).eq('id', existingUser.id)
          }

          // Asignar roles de app solicitados
          if (validSlugs.length) {
            const { data: appRows } = await admin.from('hub_app_catalog_c').select('id, slug').in('slug', validSlugs)
            const roleRows = (appRows || []).map((a: { id: string }) => ({
              user_id: existingUser.id,
              tenant_id,
              app_id: a.id,
              role,
            }))
            if (roleRows.length) {
              await admin.from('core_user_app_roles').upsert(roleRows, { onConflict: 'user_id,tenant_id,app_id' })
            }
          }

          if (validSedeId) {
            await admin.from('gp_sede_miembros').upsert(
              { empresa_id: tenant_id, sede_id: validSedeId, area_id: validAreaId, user_id: existingUser.id, is_primary: true, status: 'active' },
              { onConflict: 'sede_id,user_id' },
            )
          }

          try {
            const { data: tRow } = await admin.from('core_tenants').select('name').eq('id', tenant_id).maybeSingle()
            const tenantName = tRow?.name || 'una empresa en Qaway Hub'
            const title = `Te incorporaron a ${tenantName}`
            const body = `Ahora tienes acceso como ${role} en ${tenantName}. Cambia de empresa desde el selector superior.`
            const { data: ev } = await admin
              .from('hub_communication_events')
              .insert({
                tenant_id,
                app_slug: 'gestor_proyectos',
                event_type: 'tenant.member_added',
                entity_type: 'tenant_membership',
                entity_id: String(existingUser.id),
                actor_user_id: caller.id,
                title,
                body,
                priority: 'MEDIUM',
                payload: { tenant_id, role },
              })
              .select('id')
              .single()
            if (ev?.id) {
              const { data: notif } = await admin
                .from('hub_notifications')
                .insert({
                  event_id: ev.id,
                  tenant_id,
                  app_slug: 'gestor_proyectos',
                  type: 'tenant.member_added',
                  priority: 'MEDIUM',
                  title,
                  message: body,
                  link: '/hub/gestor_proyectos',
                  source: 'Gestor de Proyectos',
                  created_by: caller.id,
                })
                .select('id')
                .single()
              if (notif?.id) {
                await admin.from('hub_notification_recipients').insert({
                  notification_id: notif.id,
                  event_id: ev.id,
                  tenant_id,
                  recipient_user_id: existingUser.id,
                  is_read: false,
                  delivery: [{ channel: 'internal', status: 'enviado', at: new Date().toISOString() }],
                  metadata: { app_slug: 'gestor_proyectos', event_type: 'tenant.member_added' },
                })
              }
            }
          } catch {
            // No bloquear la invitación si falla la notificación in-app
          }

          return json({ ok: true, status: 'member_added' })
        }
        return json({ status: 'existing_account' })
      }

      console.error('[invite-user] email_error', JSON.stringify({ email: inviteEmail, code: mailErr.code || null, status: mailErr.status || null, message: mailErr.message || null }))
      return json({ error: 'No se pudo enviar la invitación. Intenta nuevamente.' })
    }

    return json({ ok: true })
  } catch (err) {
    console.error('[invite-user] unexpected', (err as Error)?.message || String(err))
    return json({ error: 'Ocurrió un error inesperado. Intenta nuevamente.' })
  }
})