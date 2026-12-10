# 2. Plan de Acción — Flujo `invited`, Campanita y Validación DNI

1. **BD y RLS (`supabase/migrations/20261203000000_users_read_tenant_memberships.sql`):**
   - Ampliar `users_tenant_read` para leer miembros con `tenant_memberships.status IN ('active', 'invited')` en `get_auth_tenant_id()`.
   - Crear `get_my_pending_invitations()` y `respond_tenant_invitation(p_tenant_id, p_accept)`.
2. **Edge Functions (`admin-provision-user` e `invite-user`):**
   - Vincular cuentas existentes con `tenant_memberships.status = 'invited'` y emitir notificación en `hub_communication_events` / `hub_notifications` / `hub_notification_recipients`.
3. **UI (`PermisosTab.tsx`, `SelectEstilizado.tsx`, `gpPermisosService.ts`, `NotificationPopover.tsx`):**
   - Clave provisional obligatoria basada en `dniDigitos` por país (`src/config/paises.js`).
   - Todos los campos obligatorios (sin `(opcional)`), `Invitación directa` primera, 2 filas estables en `Un usuario` y `Varios usuarios`, color de marca `#0284c7` en pestañas de `SelectEstilizado`.
   - Badge `Pendiente de aceptación` + botón `Avisar por WhatsApp` en `PermisosTab` y acciones `Aceptar` / `Rechazar` en `NotificationPopover`.
