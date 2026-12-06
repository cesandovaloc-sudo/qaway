# 03 — Implementación front y Realtime (Fase 1)

## Fecha
- 2026-11-26

## Implementado
- `services/hubNotificationService.js`: servicio real Supabase para notificaciones Hub.
  - Crea evento + notificación + destinatarios (`createHubNotification`) persistiendo antes de realtime.
  - Resuelve destinatarios por `recipientUserIds` y por nombre contra `gp_personas.user_id` del tenant.
  - Fetch de bandeja real del usuario (`fetchMyHubNotifications`), unread (`getMyHubUnreadCount`), mark read / mark all read.
  - Suscripción Realtime a `INSERT` en `hub_notification_recipients` filtrado por `recipient_user_id`.
  - Sonido in-app con WebAudio, desbloqueo por interacción del usuario.
- `NotificacionesAppPage.jsx`: fusiona notificaciones reales Supabase con demo localStorage; refresca y suscribe realtime.
- `components/InboxTab.jsx`: mark read/mark all soporta filas reales UUID (Supabase) y conserva demo local.
- `HubPanelPage.jsx`: campana usa unread real Supabase, fallback local; suscripción realtime y sonido al llegar nueva notificación.

## Compatibilidad
- Se mantiene API/flujo demo localStorage para no romper UI existente.
- Notificaciones reales se identifican por UUID de `hub_notification_recipients`.