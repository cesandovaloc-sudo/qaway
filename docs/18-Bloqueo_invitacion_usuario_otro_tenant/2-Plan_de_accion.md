# Plan de Acción: Bloqueo de Invitación de Usuarios de Otro Tenant

**Fecha:** 2026-12-10  
**Carpeta:** `docs/18-Bloqueo_invitacion_usuario_otro_tenant/`

## 1. Edge Functions (Nivel Hub compartido)

Modificar `supabase/functions/invite-user/index.ts` y `supabase/functions/admin-provision-user/index.ts`:

- Cuando el correo ya exista en Auth / `public.users` (`existingUser`):
  1. Si ya tiene membresía `active` en el **mismo** `tenant_id`, mantener respuesta `already_member`.
  2. Verificar si `existingUser.tenant_id` pertenece a otro tenant (`existingUser.tenant_id !== null && existingUser.tenant_id !== tenant_id`) **o** si existe alguna fila en `tenant_memberships` con `user_id = existingUser.id`, `tenant_id != tenant_id` y `status IN ('active', 'invited')`.
  3. Si pertenece a otro tenant: **detener la operación** antes de insertar/actualizar `tenant_memberships`, `user_app_roles`, `gp_sede_miembros` o `hub_communication_events`, y responder:
     ```json
     {
       "ok": false,
       "status": "belongs_to_other_tenant",
       "error": "Este correo ya está registrado en otra empresa de Qaway Hub. Por seguridad, solicita que use otro correo."
     }
     ```
  4. **Privacidad:** nunca incluir en la respuesta el nombre del usuario existente ni el nombre/ID del otro tenant.

## 2. Frontend (`4-gestor_proyectos` — `PermisosTab.tsx`)

En `src/pages/5-qaway-hub/4-gestor_proyectos/src/modules/configuracion/PermisosTab.tsx`:

- Detectar `data?.status === 'belongs_to_other_tenant'` tanto en el flujo por correo (`invite-user`) como en el flujo directo (`admin-provision-user`).
- En alta individual (`items.length === 1`): mostrar error explícito indicando que el correo ya está registrado en otra empresa de Qaway Hub y que se debe usar otro correo.
- En alta por lote (`items.length > 1`): contabilizar los correos bloqueados por pertenecer a otra empresa e informarlos en el resumen del lote.

## 3. Validación

- Ejecutar `typecheck` del repositorio y revisar el código modificado con búsqueda estática (`grep` / `Select-String`).
- No ejecutar `build` ni `dist` (según reglas del repositorio).
- Registrar resultados en `3-Cambios_y_validacion.md`.
