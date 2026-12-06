# 02 — Esquema Supabase Fase 1

## Fecha
- 2026-11-26

## Objetivo
- Crear tablas base del Centro de Comunicación para Fase 1, sin colisionar con tablas existentes.
- Persistir evento antes de emitir realtime.
- Aislamiento multi-tenant por RLS.

## Tablas
- `hub_communication_events`: evento de origen (quién, tenant, app, tipo, entidad, payload).
- `hub_notifications`: notificación canónica por evento.
- `hub_notification_recipients`: destinatarios y estado de lectura/entrega por usuario.
- `hub_notification_preferences`: preferencias mínimas por usuario/tenant (sonido in-app, etc.).

## Decisiones
- Prefijo `hub_` para evitar colisión con `notifications`/otras tablas futuras.
- `tenant_id` obligatorio en tablas tenant-scoped.
- `recipient_user_id` referencia `auth.users(id)`; se resuelve desde directorio GP/membresía cuando exista.
- RLS: miembro activo del tenant puede insertar eventos del tenant; destinatario puede leer/actualizar sus propias filas de `hub_notification_recipients`; lectura de notificaciones limitada a destinatarios o admins del tenant.
- Realtime: publicación para `hub_notification_recipients` (INSERT) para disparar campana/sonido.

## Migración
- `supabase/migrations/20261126170000_hub_communication_phase1.sql`

## Verificación prevista
- Tablas/índices/policies existen.
- Usuario del tenant A no ve destinatarios del tenant B.
- INSERT destinatario genera evento Realtime.
- Marcado leído solo por destinatario dueño.