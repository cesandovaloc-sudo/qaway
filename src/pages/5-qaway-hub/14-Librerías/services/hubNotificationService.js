import { supabase } from '../../../../config/supabase'

const TABLE_RECIPIENTS = 'hub_notification_recipients'
const TABLE_NOTIFICATIONS = 'hub_notifications'
const TABLE_EVENTS = 'hub_communication_events'
const TABLE_PREFS = 'hub_notification_preferences'

const soundState = {
  unlocked: false,
  audioCtx: null,
  lastPlayedAt: 0,
}

function getAudioContext() {
  if (typeof window === 'undefined') return null
  const Ctx = window.AudioContext || window.webkitAudioContext
  if (!Ctx) return null
  if (!soundState.audioCtx) soundState.audioCtx = new Ctx()
  return soundState.audioCtx
}

export function unlockNotificationSound() {
  const ctx = getAudioContext()
  if (!ctx) return false
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {})
  }
  soundState.unlocked = true
  return true
}

export function canPlayNotificationSound() {
  return soundState.unlocked
}

export async function playNotificationSound() {
  if (!soundState.unlocked) return false
  const now = Date.now()
  if (now - soundState.lastPlayedAt < 1200) return false
  const ctx = getAudioContext()
  if (!ctx) return false
  try {
    if (ctx.state === 'suspended') await ctx.resume()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(880, ctx.currentTime)
    osc.frequency.exponentialRampToValueAtTime(660, ctx.currentTime + 0.18)
    gain.gain.setValueAtTime(0.0001, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.08, ctx.currentTime + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.28)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(ctx.currentTime)
    osc.stop(ctx.currentTime + 0.3)
    soundState.lastPlayedAt = now
    return true
  } catch {
    return false
  }
}

export async function getCurrentUser() {
  const { data, error } = await supabase.auth.getUser()
  if (error) return null
  return data?.user || null
}

export async function getActiveTenantId() {
  const { data, error } = await supabase.rpc('get_auth_tenant_id')
  if (error) return null
  return data || null
}

function mapRecipientRow(row) {
  const n = row.hub_notifications || row.notification || {}
  const event = n.hub_communication_events || n.event || {}
  return {
    id: row.id,
    notification_id: row.notification_id,
    event_id: row.event_id,
    recipient_row_id: row.id,
    app_slug: n.app_slug || event.app_slug || 'hub',
    recipient_id: row.recipient_user_id,
    tenant_id: row.tenant_id,
    type: n.type || event.event_type || 'custom',
    priority: n.priority || 'MEDIUM',
    title: n.title || event.title || 'Notificación',
    message: n.message || event.body || '',
    created_at: row.created_at || n.created_at || event.created_at,
    is_read: Boolean(row.is_read),
    read_at: row.read_at,
    link: n.link || '',
    source: n.source || n.app_slug || 'Hub',
    channels: ['internal'],
    delivery: Array.isArray(row.delivery) ? row.delivery : [],
    taskResponseStatus: row.task_response_status || undefined,
    metadata: row.metadata || {},
    actor_user_id: event.actor_user_id || null,
  }
}

export async function fetchMyHubNotifications({ limit = 50 } = {}) {
  const user = await getCurrentUser()
  if (!user) return { ok: false, reason: 'no-user', notifications: [] }

  const { data, error } = await supabase
    .from(TABLE_RECIPIENTS)
    .select(`
      id, notification_id, event_id, tenant_id, recipient_user_id, is_read, read_at, delivery, task_response_status, metadata, created_at,
      hub_notifications:notification_id (
        id, event_id, tenant_id, app_slug, type, priority, title, message, link, source, created_by, created_at,
        hub_communication_events:event_id (
          id, tenant_id, app_slug, event_type, entity_type, entity_id, actor_user_id, title, body, priority, payload, created_at
        )
      )
    `)
    .eq('recipient_user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(limit)

  if (error) return { ok: false, reason: error.message, notifications: [] }
  return { ok: true, notifications: (data || []).map(mapRecipientRow) }
}

export async function getMyHubUnreadCount() {
  const user = await getCurrentUser()
  if (!user) return 0
  const { count, error } = await supabase
    .from(TABLE_RECIPIENTS)
    .select('id', { count: 'exact', head: true })
    .eq('recipient_user_id', user.id)
    .eq('is_read', false)
  if (error) return 0
  return count || 0
}

export async function markHubRecipientRead(recipientRowId, isRead = true) {
  const user = await getCurrentUser()
  if (!user || !recipientRowId) return { ok: false }
  const patch = {
    is_read: Boolean(isRead),
    read_at: isRead ? new Date().toISOString() : null,
  }
  const { data, error } = await supabase
    .from(TABLE_RECIPIENTS)
    .update(patch)
    .eq('id', recipientRowId)
    .eq('recipient_user_id', user.id)
    .select('id, is_read, read_at')
    .single()
  if (error) return { ok: false, reason: error.message }
  return { ok: true, row: data }
}

export async function markAllMyHubNotificationsRead() {
  const user = await getCurrentUser()
  if (!user) return { ok: false, updated: 0 }
  const { data, error } = await supabase
    .from(TABLE_RECIPIENTS)
    .update({ is_read: true, read_at: new Date().toISOString() })
    .eq('recipient_user_id', user.id)
    .eq('is_read', false)
    .select('id')
  if (error) return { ok: false, updated: 0, reason: error.message }
  return { ok: true, updated: (data || []).length }
}

export async function subscribeToMyHubNotifications(onInsert) {
  const user = await getCurrentUser()
  if (!user) return () => {}

  const channel = supabase
    .channel(`hub-notif-${user.id}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: TABLE_RECIPIENTS,
        filter: `recipient_user_id=eq.${user.id}`,
      },
      async (payload) => {
        try {
          const row = payload?.new
          if (!row?.id) return
          // Fetch enriched row for UI shape
          const { data } = await supabase
            .from(TABLE_RECIPIENTS)
            .select(`
              id, notification_id, event_id, tenant_id, recipient_user_id, is_read, read_at, delivery, task_response_status, metadata, created_at,
              hub_notifications:notification_id (
                id, event_id, tenant_id, app_slug, type, priority, title, message, link, source, created_by, created_at,
                hub_communication_events:event_id (
                  id, tenant_id, app_slug, event_type, entity_type, entity_id, actor_user_id, title, body, priority, payload, created_at
                )
              )
            `)
            .eq('id', row.id)
            .single()
          if (data) onInsert?.(mapRecipientRow(data))
        } catch {
          // ignore realtime enrichment errors
        }
      }
    )
    .subscribe()

  return () => {
    try { supabase.removeChannel(channel) } catch {}
  }
}

async function resolveRecipientUserIds({ tenantId, recipientUserIds = [], recipientNames = [] }) {
  const ids = new Set((recipientUserIds || []).filter(Boolean))

  // Resolve by gp_personas name/email against user_id in same empresa/tenant
  const names = (recipientNames || []).map((n) => String(n || '').trim()).filter(Boolean)
  if (tenantId && names.length) {
    const { data } = await supabase
      .from('gp_personas')
      .select('id, user_id, nombres, apellidos, nombre_completo, correo')
      .eq('empresa_id', tenantId)
      .eq('activo', true)
      .not('user_id', 'is', null)
    for (const person of data || []) {
      if (!person.user_id) continue
      const full = String(person.nombre_completo || `${person.nombres || ''} ${person.apellidos || ''}`).trim().toLowerCase()
      const correo = String(person.correo || '').trim().toLowerCase()
      if (names.some((n) => n.toLowerCase() === full || (correo && n.toLowerCase() === correo))) {
        ids.add(person.user_id)
      }
    }
  }

  return Array.from(ids)
}

export async function createHubNotification({
  tenantId,
  appSlug = 'hub',
  eventType = 'custom',
  entityType = null,
  entityId = null,
  actorUserId = null,
  title,
  body = '',
  priority = 'MEDIUM',
  link = '',
  source = null,
  recipientUserIds = [],
  recipientNames = [],
  payload = {},
}) {
  const user = await getCurrentUser()
  const resolvedTenantId = tenantId || await getActiveTenantId()
  if (!resolvedTenantId) return { ok: false, reason: 'no-tenant' }
  if (!title || !String(title).trim()) return { ok: false, reason: 'missing-title' }

  const recipients = await resolveRecipientUserIds({ tenantId: resolvedTenantId, recipientUserIds, recipientNames })
  if (recipients.length === 0) return { ok: false, reason: 'no-recipients', recipients: [] }

  const actor = actorUserId || user?.id || null
  const eventRow = {
    tenant_id: resolvedTenantId,
    app_slug: appSlug,
    event_type: eventType,
    entity_type: entityType,
    entity_id: entityId == null ? null : String(entityId),
    actor_user_id: actor,
    title: String(title).trim(),
    body: body || '',
    priority,
    payload: payload || {},
  }

  const { data: eventData, error: eventError } = await supabase
    .from(TABLE_EVENTS)
    .insert(eventRow)
    .select('id')
    .single()
  if (eventError || !eventData?.id) return { ok: false, reason: eventError?.message || 'event-insert-failed' }

  const notifRow = {
    event_id: eventData.id,
    tenant_id: resolvedTenantId,
    app_slug: appSlug,
    type: eventType,
    priority,
    title: String(title).trim(),
    message: body || '',
    link: link || '',
    source: source || appSlug,
    created_by: actor,
  }
  const { data: notifData, error: notifError } = await supabase
    .from(TABLE_NOTIFICATIONS)
    .insert(notifRow)
    .select('id')
    .single()
  if (notifError || !notifData?.id) return { ok: false, reason: notifError?.message || 'notification-insert-failed', eventId: eventData.id }

  const recipientRows = recipients.map((recipientUserId) => ({
    notification_id: notifData.id,
    event_id: eventData.id,
    tenant_id: resolvedTenantId,
    recipient_user_id: recipientUserId,
    is_read: false,
    delivery: [{ channel: 'internal', status: 'enviado', at: new Date().toISOString() }],
    metadata: { app_slug: appSlug, event_type: eventType },
  }))

  const { data: insertedRecipients, error: recipError } = await supabase
    .from(TABLE_RECIPIENTS)
    .insert(recipientRows)
    .select('id, recipient_user_id')
  if (recipError) return { ok: false, reason: recipError?.message || 'recipient-insert-failed', eventId: eventData.id, notificationId: notifData.id }

  return {
    ok: true,
    eventId: eventData.id,
    notificationId: notifData.id,
    recipientIds: (insertedRecipients || []).map((r) => r.recipient_user_id),
  }
}

export async function emitTaskAssignmentHubNotification({ task, tenantId, actorUserId, directorio = [] }) {
  const ownerName = String(task?.owner || '').trim()
  if (!ownerName) return { ok: false, reason: 'no-owner' }

  // Prefer explicit user IDs from directorio (GP2 contacts) by name match
  const recipientUserIds = []
  const ownerNorm = ownerName.toLowerCase()
  for (const person of directorio || []) {
    const name = String(person?.nombre || person?.display_name || '').trim().toLowerCase()
    const uid = person?.userId || person?.user_id
    if (uid && name && name === ownerNorm) recipientUserIds.push(uid)
  }

  const title = `Tarea asignada: ${String(task?.title || 'Tarea').trim()}`
  const bodyParts = [`Asignada a ${ownerName}`]
  if (task?.due) bodyParts.push(`vence el ${task.due}`)
  if (task?.assignedBy) bodyParts.push(`por ${task.assignedBy}`)

  return createHubNotification({
    tenantId,
    appSlug: 'gestor_proyectos',
    eventType: 'task.assigned',
    entityType: 'gp_task',
    entityId: task?.id,
    actorUserId,
    title,
    body: bodyParts.join(' · '),
    priority: String(task?.priority || '').toLowerCase() === 'alta' ? 'HIGH' : 'MEDIUM',
    link: '/hub/gestor_proyectos',
    source: 'Gestor de Proyectos',
    recipientUserIds,
    recipientNames: recipientUserIds.length ? [] : [ownerName],
    payload: {
      taskId: task?.id,
      taskTitle: task?.title,
      owner: ownerName,
      due: task?.due || null,
      assignedBy: task?.assignedBy || null,
    },
  })
}