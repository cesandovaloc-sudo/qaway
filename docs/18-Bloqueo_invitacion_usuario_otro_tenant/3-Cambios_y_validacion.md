# Cambios Aplicados y Validación

**Fecha:** 2026-12-10  
**Carpeta:** `docs/18-Bloqueo_invitacion_usuario_otro_tenant/`

## 1. Cambios Realizados

### A. Edge Functions (Supabase)
1. **`supabase/functions/invite-user/index.ts`**
   - Al detectar una cuenta existente en Auth/`public.users` que no es `already_member` del tenant solicitante, valida si `existingUser.tenant_id !== tenant_id` o si tiene una fila en `tenant_memberships` con `tenant_id != tenant_id` y `status IN ('active', 'invited')`.
   - Si pertenece a otro tenant, aborta antes de crear/actualizar `tenant_memberships`, `user_app_roles`, `gp_sede_miembros` o `hub_communication_events`, y retorna:
     - `status: 'belongs_to_other_tenant'`
     - `error: 'Este correo ya está registrado en otra empresa de Qaway Hub. Por seguridad, solicita que use otro correo.'`

2. **`supabase/functions/admin-provision-user/index.ts`**
   - Aplica la misma validación de aislamiento cuando `createUser` detecta que el correo ya existe en Auth.
   - Bloquea la creación de membresías cruzadas y retorna `status: 'belongs_to_other_tenant'` sin exponer nombre del usuario ni nombre de la otra empresa.

### B. Frontend (`4-gestor_proyectos`)
3. **`src/pages/5-qaway-hub/4-gestor_proyectos/src/modules/configuracion/PermisosTab.tsx`**
   - Maneja `data?.status === 'belongs_to_other_tenant'` en ambos flujos (`correo` y `directo`).
   - En alta individual: muestra alerta de error indicando que el correo ya está registrado en otra empresa de Qaway Hub y debe usar otro correo.
   - En alta por lote: reporta explícitamente cuántos correos fueron bloqueados por pertenecer a otra empresa junto con la lista de correos afectados.

## 2. Validación Ejecutada

- **`npx tsc --noEmit`** en `src/pages/5-qaway-hub/4-gestor_proyectos`: **OK (exit code 0, sin errores)**.
- **Revisión estática (`Select-String`)**: confirmada presencia de `belongs_to_other_tenant` en los 3 archivos modificados.

## 3. Pendientes Operativos (Fuera del repo local)

- Desplegar las Edge Functions actualizadas (`invite-user` y `admin-provision-user`) en Supabase para que el bloqueo aplique contra el backend remoto.
- Si deseas limpiar la invitación previa de prueba (`connectingperu.online@gmail.com` en "Constructora Los Olivos"), eliminar la fila `c3424a16-97fc-4e03-a8b9-5caeb42e1fc2` en `tenant_memberships` (y su `user_app_roles` / `gp_sede_miembros` asociado en ese `tenant_id`).
