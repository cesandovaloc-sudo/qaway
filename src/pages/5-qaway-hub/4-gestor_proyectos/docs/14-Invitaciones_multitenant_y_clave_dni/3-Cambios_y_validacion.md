# 3. Cambios y Validación — Invitaciones Multi-Tenant y Clave DNI

## Acreditación de Migraciones SQL
- **`supabase/migrations/20261203000000_users_read_tenant_memberships.sql`**
  - **Estado:** **[EJECUTADO Y VALIDADO]** (2026-12-03, proyecto `qrusdsqgygfolxfrafyd`).
  - **Resultado:** Política `users_tenant_read` actualizada para `'active'` y `'invited'` en el tenant activo; RPCs `get_my_pending_invitations()` y `respond_tenant_invitation(uuid, boolean)` creados y habilitados para `authenticated`.

## Cambios Implementados y Validados
- **Edge Functions desplegadas:** `admin-provision-user` e `invite-user` (`supabase functions deploy admin-provision-user invite-user`).
- **Frontend GP (`13-Gestor_Proyectos`):**
  - `src/config/paises.js`: agregados `dniLabel` y `dniDigitos` por país (`Perú: 8`).
  - `SelectEstilizado.tsx`: `fontWeight: 400` en el disparador y color de marca `#0284c7` en pestañas `Sede principal` / `Sedes externas`.
  - `PermisosTab.tsx`: `Invitación directa` primera, 4 botones uniformes, 2 filas estables en `Un usuario` y `Varios usuarios`, todos los campos obligatorios, validación DNI numérica por país, tarjeta `vinculado`, badge `Pendiente de aceptación` y envío por WhatsApp.
  - `gpPermisosService.ts`: soporte de miembros multi-tenant (`active` / `invited`).
  - `NotificationPopover.tsx`: listado de `get_my_pending_invitations()` con botones `Aceptar` / `Rechazar`.
- **Validación en navegador (`http://localhost:4100/hub/gestor_proyectos/configuracion/permisos`):**
  - Verificados 4 botones, 2 filas estables en `1280×800`, ausencia de `(opcional)`, filtro numérico DNI de 8 dígitos y color de marca en `SelectEstilizado`.
- **Selector de empresa previo al ingreso y cambio en Topbar + mensajes ámbar:**
  - `App.tsx`: consulta `get_my_tenant_memberships()` antes de montar el shell; si el usuario pertenece a 2+ empresas activas y no eligió en la sesión, muestra selector centrado de empresa y ejecuta `set_active_tenant(p_tenant_id)`.
  - `Topbar.tsx`: agrega sección `CAMBIAR DE EMPRESA` en el menú de perfil para alternar entre empresas activas con recarga limpia.
  - `PermisosTab.tsx`: avisos de alta en estilo **ámbar** (`pendiente`) con mensajes sutiles de espera/activación.
  - Validado funcionalmente por el usuario (notificación en campanita con `Aceptar`/`Rechazar`, ingreso a la nueva empresa y cambio de empresa) y verificado `typecheck` sin errores en `App.tsx` y `Topbar.tsx`.
