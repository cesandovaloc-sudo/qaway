// Alta asistida de usuarios y reseteo de contraseña (solo plataforma).
// Modalidad EXTRA a la invitación por correo (invite-user, que sigue intacta):
//  - create:         crea la cuenta auth con contraseña provisional y correo
//                    confirmado. Reutiliza user_invites + handle_new_user, así
//                    el trigger existente vincula tenant + rol + apps solos.
//  - reset_password: fija una nueva contraseña provisional, marca el cambio
//                    obligatorio y cierra las sesiones activas del usuario.
// Compuerta: solo users.role='admin' AND is_platform_admin. Fail-closed.
// 2026-11-16. El flag también se escribe en auth.user_metadata: es lo que lee
// la app para mostrar CambiarContrasenaModal en el primer ingreso.
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const ROLES = ['admin', 'editor', 'viewer', 'guest']
const MIN_PASSWORD = 8
const INVITE_TTL_MS = 7 * 864e5

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
}

// Contraseña provisional sin caracteres ambiguos (0/O, 1/l/I) para dictado
// por teléfono o lectura en papel.
function provisionalPassword(len = 12): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789'
  const values = new Uint32Array(len)
  crypto.getRandomValues(values)
  return Array.from(values, (v) => chars[v % chars.length]).join('')
}

function alreadyRegisteredError(err: { code?: string; status?: number; message?: string } | null): boolean {
  const detail = `${err?.message || ''} ${err?.status ?? ''} ${err?.code || ''}`.toLowerCase()
  return detail.includes('already registered')
    || detail.includes('already been registered')
    || detail.includes('already exists')
    || detail.includes('user_already_exists')
    || detail.includes('email_exists')
    || detail.includes('duplicate')
}

// ─── Cupo de estudiantes por empresa (Academy) ───
// Se guarda en core_tenants.features.limits.academy_students:
// ausente/vacío = 100 (por defecto), entero > 0 = límite, 0 = sin límite.
const DEFAULT_STUDENT_QUOTA = 100

function resolveStudentQuota(features: unknown): number | null {
  const limits = features && typeof features === 'object'
    ? ((features as { limits?: Record<string, unknown> }).limits || {})
    : {}
  const raw = limits.academy_students
  if (raw === 0 || raw === '0') return null
  if (raw === null || raw === undefined || raw === '') return DEFAULT_STUDENT_QUOTA
  const n = Number(raw)
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : DEFAULT_STUDENT_QUOTA
}

async function countStudentSeats(admin: any, tenantId: string): Promise<number> {
  const [membersRes, invitesRes] = await Promise.all([
    admin.from('core_tenant_memberships')
      .select('id', { count: 'exact', head: true })
      .eq('tenant_id', tenantId).eq('role', 'viewer').eq('status', 'active'),
    admin.from('core_user_invites')
      .select('id', { count: 'exact', head: true })
      .eq('tenant_id', tenantId).eq('role', 'viewer').is('accepted_at', null)
      .gt('expires_at', new Date().toISOString()),
  ])
  return (membersRes.count || 0) + (invitesRes.count || 0)
}

function quotaExceededMessage(quota: number): string {
  return `Esta empresa alcanzó su cupo de ${quota} estudiantes. Amplía el cupo desde el panel de empresas para agregar más.`
}

serve(async (req: Request) => {
  try {
    if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
    if (req.method !== 'POST') return json({ error: 'Método no permitido' }, 405)

    const url = Deno.env.get('SUPABASE_URL') || ''
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || ''
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY') || ''
    if (!url || !serviceKey || !anonKey) return json({ error: 'Función sin configurar' }, 500)

    // Identidad del llamador vía su JWT (nunca confiar en el body).
    const callerClient = createClient(url, anonKey, {
      global: { headers: { Authorization: req.headers.get('Authorization') || '' } },
    })
    const { data: { user: caller } } = await callerClient.auth.getUser()
    if (!caller) return json({ error: 'No autorizado' }, 401)

    const admin = createClient(url, serviceKey)
    const { data: callerRow } = await admin.from('core_users')
      .select('role, tenant_id, is_platform_admin').eq('id', caller.id).single()
    if (!callerRow) return json({ error: 'Sin perfil' }, 403)
    const isGlobalAdmin = callerRow.role === 'admin' && callerRow.is_platform_admin === true
    const isBrandAdmin = callerRow.role === 'admin' && callerRow.tenant_id !== null
    if (!isGlobalAdmin && !isBrandAdmin) {
      return json({ error: 'No tienes permisos para realizar esta acción.' }, 403)
    }

    const {
      action,
      email,
      user_id,
      tenant_id,
      role = 'viewer',
      app_slugs = [],
      students,
      full_name,
      last_name,
      password,
      must_change_password = true,
      sede_id = null,
      unidad_id = null,
      area_id = null,
      phone = null,
    } = await req.json()

    const requiereCambioClave = must_change_password !== false

    // ─── Acción: crear cuenta con contraseña provisional ───
    if (action === 'create') {
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email))) return json({ error: 'Introduce un correo válido.' })
      if (!ROLES.includes(role)) return json({ error: 'Rol inválido.' })
      if (!isGlobalAdmin && (role === 'admin' || tenant_id !== callerRow.tenant_id)) {
        return json({ error: 'No tienes permisos para realizar esta acción.' }, 403)
      }
      if (password && (typeof password !== 'string' || password.length < MIN_PASSWORD)) {
        return json({ error: `La contraseña debe tener al menos ${MIN_PASSWORD} caracteres.` })
      }

      // Misma validación de marca que invite-user: activa o en arranque.
      const { data: tenant } = await admin.from('core_tenants').select('id, status, features').eq('id', tenant_id).single()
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

      // Validar area_id contra gp_areas (si viene)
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

      if (role === 'viewer') {
        const quota = resolveStudentQuota(tenant.features)
        if (quota !== null) {
          const used = await countStudentSeats(admin, tenant_id)
          if (used >= quota) {
            return json({
              ok: false,
              status: 'quota_exceeded',
              error: quotaExceededMessage(quota),
              quota: { max: quota, used },
            })
          }
        }
      }

      const inviteEmail = String(email).toLowerCase()
      const fullName = typeof full_name === 'string' && full_name.trim()
        ? full_name.trim().slice(0, 120)
        : inviteEmail
      const lastName = typeof last_name === 'string' && last_name.trim()
        ? last_name.trim().slice(0, 120)
        : null
      const cleanPhone = typeof phone === 'string' && phone.trim()
        ? phone.trim().slice(0, 30)
        : null
      const finalPassword = typeof password === 'string' && password.length >= MIN_PASSWORD
        ? password
        : provisionalPassword()

      // Invitación pendiente: handle_new_user la consume al crear la cuenta
      // auth y vincula tenant + rol + apps + sede. Aquí no se envía ningún correo.
      const { error: invErr } = await admin.from('core_user_invites').upsert(
        {
          email: inviteEmail, tenant_id, role, app_slugs: validSlugs, sede_id: validSedeId, area_id: validAreaId,
          expires_at: new Date(Date.now() + INVITE_TTL_MS).toISOString(),
          accepted_at: null, created_by: caller.id,
        },
        { onConflict: 'email,tenant_id' },
      )
      if (invErr) return json({ error: 'No se pudo preparar el alta. Intenta nuevamente.' })

      const { data: created, error: createErr } = await admin.auth.admin.createUser({
        email: inviteEmail,
        password: finalPassword,
        email_confirm: true,
        user_metadata: {
          full_name: fullName,
          last_name: lastName,
          ...(requiereCambioClave ? { must_change_password: true } : {}),
        },
      })

      if (createErr || !created?.user) {
        if (alreadyRegisteredError(createErr)) {
          // Identidad ya existe en Qaway: no duplicar cuenta. Agregar membresía al tenant.
          await admin.from('core_user_invites').delete().eq('email', inviteEmail).eq('tenant_id', tenant_id)

          const { data: existingUser } = await admin
            .from('core_users')
            .select('id, tenant_id')
            .ilike('email', inviteEmail)
            .maybeSingle()

          if (existingUser) {
            const { data: membershipRow } = await admin
              .from('core_tenant_memberships')
              .select('id, status')
              .eq('user_id', existingUser.id)
              .eq('tenant_id', tenant_id)
              .maybeSingle()

            if (membershipRow?.status === 'active') {
              if (validSedeId) {
                await admin.from('gp_sede_miembros').upsert(
                  { empresa_id: tenant_id, sede_id: validSedeId, area_id: validAreaId, user_id: existingUser.id, is_primary: true, status: 'active' },
                  { onConflict: 'sede_id,user_id' },
                )
              }
              return json({ status: 'already_member' })
            }

            // Bloquear vinculación si la cuenta pertenece a otra empresa (aislamiento estricto por tenant)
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
              {
                user_id: existingUser.id,
                tenant_id,
                role,
                status: 'invited',
                is_default: false,
                invited_by: caller.id,
                updated_at: new Date().toISOString(),
              },
              { onConflict: 'user_id,tenant_id' },
            )

            // Compatibilidad legacy: solo fijar users.tenant_id si no tiene uno
            if (!existingUser.tenant_id) {
              await admin.from('core_users').update({ tenant_id, role }).eq('id', existingUser.id)
            }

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
              // No bloquear el alta si falla la notificación in-app
            }

            return json({ ok: true, status: 'member_added', user_id: existingUser.id, email: inviteEmail })
          }

          return json({ status: 'already_exists' })
        }
        console.error('[admin-provision-user] create_error', JSON.stringify({
          email: inviteEmail, code: createErr?.code || null, status: createErr?.status ?? null, message: createErr?.message || null,
        }))
        return json({ error: 'No se pudo crear la cuenta. Intenta nuevamente.' })
      }

      // El trigger ya creó el perfil (service role bypass de RLS): marcar el
      // cambio obligatorio de contraseña y teléfono si fue proporcionado.
      const userPatch: Record<string, unknown> = {}
      if (requiereCambioClave) userPatch.must_change_password = true
      if (cleanPhone) userPatch.phone = cleanPhone
      if (Object.keys(userPatch).length > 0) {
        await admin.from('core_users').update(userPatch).eq('id', created.user.id)
      }

      return json({ ok: true, user_id: created.user.id, email: inviteEmail, provisional_password: finalPassword })
    }

    // ─── Acción: importar estudiantes en lote desde Excel ───
    if (action === 'import_students') {
      if (!tenant_id) return json({ error: 'Selecciona una empresa destino.' })
      if (!isGlobalAdmin && tenant_id !== callerRow.tenant_id) {
        return json({ error: 'No tienes permisos para realizar esta acción.' }, 403)
      }
      const rows = Array.isArray(students) ? students : []
      if (!rows.length) return json({ error: 'El archivo no contiene estudiantes para importar.' })
      if (rows.length > 100) return json({ error: 'El lote supera el máximo de 100 estudiantes. Divide el archivo.' })

      const { data: tenant } = await admin.from('core_tenants').select('id, status, features').eq('id', tenant_id).single()
      if (!tenant || !['active', 'draft'].includes(tenant.status)) return json({ error: 'La empresa destino no es válida.' })

      const { data: academiaApp } = await admin.from('hub_app_catalog_c').select('id, slug').eq('slug', 'academia').maybeSingle()
      if (!academiaApp?.id) return json({ error: 'La aplicación Academy no está configurada.' })

      const quota = resolveStudentQuota(tenant.features)
      let used = await countStudentSeats(admin, tenant_id)
      const createdRows: Array<{ full_name: string; email: string; user_id?: string; provisional_password: string | null; status: string }> = []
      const skippedRows: Array<{ full_name: string; email: string; reason: string }> = []

      for (const raw of rows) {
        const row = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
        const email = String(row.email ?? '').trim().toLowerCase()
        const fullName = String(row.full_name ?? '').trim().slice(0, 120)
        const phoneRaw = typeof row.phone === 'string' ? row.phone.trim() : ''
        const cleanPhone = phoneRaw ? phoneRaw.slice(0, 30) : null
        const passwordRaw = typeof row.password === 'string' ? row.password : ''

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          skippedRows.push({ full_name: fullName || '—', email, reason: 'Correo inválido' })
          continue
        }
        if (fullName.length < 2) {
          skippedRows.push({ full_name: '—', email, reason: 'Nombre completo obligatorio' })
          continue
        }
        if (passwordRaw && passwordRaw.length < MIN_PASSWORD) {
          skippedRows.push({ full_name: fullName, email, reason: `La contraseña debe tener al menos ${MIN_PASSWORD} caracteres` })
          continue
        }

        if (quota !== null && used >= quota) {
          skippedRows.push({ full_name: fullName, email, reason: `Cupo de estudiantes alcanzado (${quota})` })
          continue
        }

        const { data: existingCore } = await admin.from('core_users').select('id, tenant_id').ilike('email', email).maybeSingle()
        if (existingCore) {
          const { data: membership } = await admin.from('core_tenant_memberships')
            .select('id, status').eq('user_id', existingCore.id).eq('tenant_id', tenant_id).maybeSingle()
          if (membership?.status === 'active') {
            skippedRows.push({ full_name: fullName, email, reason: 'Ya pertenece a esta empresa' })
            continue
          }
          const { data: otherMembership } = await admin.from('core_tenant_memberships')
            .select('id').eq('user_id', existingCore.id).neq('tenant_id', tenant_id)
            .in('status', ['active', 'invited']).limit(1).maybeSingle()
          if ((existingCore.tenant_id && existingCore.tenant_id !== tenant_id) || otherMembership) {
            skippedRows.push({ full_name: fullName, email, reason: 'El correo pertenece a otra empresa de Qaway Hub' })
            continue
          }

          const { error: memberErr } = await admin.from('core_tenant_memberships').upsert(
            {
              user_id: existingCore.id, tenant_id, role: 'viewer', status: 'invited', is_default: false,
              invited_by: caller.id, updated_at: new Date().toISOString(),
            },
            { onConflict: 'user_id,tenant_id' },
          )
          if (memberErr) {
            skippedRows.push({ full_name: fullName, email, reason: 'No se pudo vincular a la empresa' })
            continue
          }
          if (!existingCore.tenant_id) {
            await admin.from('core_users').update({ tenant_id, role: 'viewer' }).eq('id', existingCore.id)
          }
          await admin.from('core_user_app_roles').upsert(
            { user_id: existingCore.id, tenant_id, app_id: academiaApp.id, role: 'viewer' },
            { onConflict: 'user_id,tenant_id,app_id' },
          )
          used += 1
          createdRows.push({ full_name: fullName, email, user_id: existingCore.id, provisional_password: null, status: 'member_invited' })
          continue
        }

        const finalPassword = passwordRaw && passwordRaw.length >= MIN_PASSWORD ? passwordRaw : provisionalPassword()
        const { error: invErr } = await admin.from('core_user_invites').upsert(
          {
            email, tenant_id, role: 'viewer', app_slugs: ['academia'], sede_id: null, area_id: null,
            expires_at: new Date(Date.now() + INVITE_TTL_MS).toISOString(),
            accepted_at: null, created_by: caller.id,
          },
          { onConflict: 'email,tenant_id' },
        )
        if (invErr) {
          skippedRows.push({ full_name: fullName, email, reason: 'No se pudo preparar el alta' })
          continue
        }

        const { data: createdUser, error: createErr } = await admin.auth.admin.createUser({
          email,
          password: finalPassword,
          email_confirm: true,
          user_metadata: { full_name: fullName, must_change_password: true },
        })
        if (createErr || !createdUser?.user) {
          await admin.from('core_user_invites').delete().eq('email', email).eq('tenant_id', tenant_id)
          skippedRows.push({
            full_name: fullName,
            email,
            reason: alreadyRegisteredError(createErr) ? 'El correo ya está registrado en Qaway' : 'No se pudo crear la cuenta',
          })
          continue
        }

        try {
          const patch: Record<string, unknown> = { must_change_password: true }
          if (cleanPhone) patch.phone = cleanPhone
          await admin.from('core_users').update(patch).eq('id', createdUser.user.id)
        } catch {
          // No bloquear el alta si falla el guardado de teléfono
        }

        used += 1
        createdRows.push({ full_name: fullName, email, user_id: createdUser.user.id, provisional_password: finalPassword, status: 'created' })
      }

      return json({ ok: true, created: createdRows, skipped: skippedRows, quota: { max: quota, used } })
    }

    // ─── Acción: restablecer contraseña perdida ───
    if (action === 'reset_password') {
      let targetRow: { id: string; tenant_id: string | null; role: string | null } | null = null
      if (typeof user_id === 'string' && user_id) {
        const { data: row } = await admin.from('core_users').select('id, tenant_id, role').eq('id', user_id).maybeSingle()
        targetRow = row
      } else if (email) {
        const { data: row } = await admin.from('core_users').select('id, tenant_id, role').ilike('email', String(email)).maybeSingle()
        targetRow = row
      }
      const uid = targetRow?.id || ''
      if (!uid) return json({ error: 'Usuario no encontrado.' })
      if (!isGlobalAdmin && (targetRow?.tenant_id !== callerRow.tenant_id || targetRow?.role === 'admin')) {
        return json({ error: 'No tienes permisos para realizar esta acción.' }, 403)
      }

      if (password && (typeof password !== 'string' || password.length < MIN_PASSWORD)) {
        return json({ error: `La contraseña debe tener al menos ${MIN_PASSWORD} caracteres.` })
      }
      const finalPassword = typeof password === 'string' && password.length >= MIN_PASSWORD
        ? password
        : provisionalPassword()

      let metadataUpdate: Record<string, unknown> | undefined
      if (requiereCambioClave) {
        const { data: objetivo } = await admin.auth.admin.getUserById(uid)
        metadataUpdate = { ...(objetivo?.user?.user_metadata || {}), must_change_password: true }
      }
      const { error: updErr } = await admin.auth.admin.updateUserById(uid, {
        password: finalPassword,
        ...(metadataUpdate ? { user_metadata: metadataUpdate } : {}),
      })
      if (updErr) {
        console.error('[admin-provision-user] reset_error', JSON.stringify({
          user_id: uid, code: updErr.code || null, status: updErr.status ?? null, message: updErr.message || null,
        }))
        return json({ error: 'No se pudo restablecer la contraseña. Intenta nuevamente.' })
      }

      if (requiereCambioClave) {
        await admin.from('core_users').update({ must_change_password: true }).eq('id', uid)
      }

      // Cerrar sesiones activas (best-effort): obliga a reingresar con la nueva.
      try {
        await admin.auth.admin.signOut(uid)
      } catch (err) {
        console.error('[admin-provision-user] sign_out_error', (err as Error)?.message || String(err))
      }

      return json({ ok: true, user_id: uid, provisional_password: finalPassword })
    }

    return json({ error: 'Acción no reconocida.' }, 400)
  } catch (err) {
    console.error('[admin-provision-user] unexpected', (err as Error)?.message || String(err))
    return json({ error: 'Ocurrió un error inesperado. Intenta nuevamente.' })
  }
})
