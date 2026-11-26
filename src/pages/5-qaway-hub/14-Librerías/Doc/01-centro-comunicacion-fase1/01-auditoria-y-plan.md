# 01 — Auditoría y plan (Fase 1)

## Fecha
- 2026-11-26

## Objetivo inmediato
- Permitir que un usuario del tenant asigne una tarea/acción y el destinatario vea notificación in-app y reciba sonido (cuando el Hub esté abierto y el navegador lo permita).

## Auditoría (solo lectura, ya realizada)

### Reutilizable
- Identidad/membresías: `tenant_memberships`, `user_active_context`, `get_auth_tenant_id()`.
- UI base: `14-Librerías/NotificacionesAppPage.jsx` + tabs + `notificationEngine.js` (hoy localStorage demo).
- GP2 DB: `gp_tareas`, `gp_tarea_responsables_r`, `gp_equipos`, `gp_equipo_miembros_r`, reuniones.

### Brechas
- No hay tablas Supabase de notificaciones/comunicación interna.
- Motor actual es localStorage demo, sin cross-user real.
- No hay sonido real.
- GP2 asigna por nombre/metadata en varios flujos; `gp_tarea_responsables_r` existe pero no es fuente principal en front.
- `conversations/messages/message_embeddings` existentes son de AI/chatbot; no reutilizar para chat interno.

## Plan Fase 1 (mínima, real)
1. **DB Supabase**: crear tablas `communication_events`, `notifications`, `notification_recipients`, `notification_preferences` + RLS + índices + grants mínimos. Persistir antes de emitir.
2. **Servicio front**: adaptar/crear servicio real Supabase para listar unread, marcar leído, crear notificación, suscribirse Realtime.
3. **UI Hub**: conectar campana/bandeja a datos reales; agregar sonido in-app con permiso/gesto.
4. **Integración GP2**: al asignar tarea, crear evento/notificación al responsable resuelto (user/member). Mantener compatibilidad con flujo actual.
5. **Verificación**: pruebas de lint/flujo, SQL checks, documentar pendientes. Sin borrar demo legacy; migración gradual.

## Reglas
- No modificar `conversations/messages` AI existentes.
- Multi-tenant + RLS desde el inicio.
- No parches destructivos.
- Documentar cada paso en esta carpeta.