# 04 — Integración GP2 y verificación (Fase 1)

## Fecha
- 2026-11-26

## Integración GP2
- `13-Gestor_Proyectos2/src/modules/tareas-2/Tareas2View.tsx` (`onAssign` de `AsignarTareaDrawer`):
  - Mantiene flujo existente: guarda tarea, emite notificación local GP2, notify UI.
  - Agrega emisión real Hub: `emitTaskAssignmentHubNotification` si `notifyAssignee !== false`.
  - Pasa `task`, `tenantId` (`perfilVisible.tenantId`) y `directorio` (`perfilVisible.contactos`) para resolver destinatario a usuario.

## Resolución de destinatario
- Primero: match por nombre en `directorio` con `userId/user_id`.
- Fallback: busca en `gp_personas` (`empresa_id=tenantId`, `activo=true`, `user_id not null`) por nombre completo/correo.
- Si no hay usuario resoluble, no inventa destinatario: retorna `no-recipients`.

## Verificación realizada
- Migración aplicada: `hub_communication_phase1` éxito.
- SQL: existen tablas `hub_communication_events`, `hub_notifications`, `hub_notification_recipients`, `hub_notification_preferences`.
- `git status` confirma cambios Fase 1 y archivos preexistentes no incluidos.

## Pendientes / riesgo
- Validación visual manual en Hub: usuario A asigna tarea, usuario B recibe campana+sonido.
- Sonido depende de gesto previo del navegador (se desbloquea en pointerdown/keydown).
- RLS `hub_notifications_select` permite lectura por membresía activa del tenant (simplificación Fase 1); destinatarios reales quedan restringidos en `hub_notification_recipients`.
- Directorio/contactos GP2 pueden no traer `userId`; fallback por `gp_personas` depende de que `user_id` esté poblado.
- No se implementó borrado real de notificaciones Supabase en Fase 1.