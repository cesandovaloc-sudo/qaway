# 1. Cambios y Validación — Arquitectura `acad_staff_members` y Permisos (Opción C)

**Fecha:** 2026-12-17  
**Proyecto:** Supabase Central (`qrusdsqgygfolxfrafyd`)  
**Estado SQL:** **[EJECUTADO Y VALIDADO — 2026-12-17]**

---

## 1. Base de Datos (`supabase/migrations/20261217100000_acad_staff_members_and_permissions.sql`)

- Creada la tabla `public.acad_staff_members` (`id`, `user_id`, `tenant_id`, `funcion` `CHECK ('teacher' | 'staff' | 'support')`, `status` `CHECK ('active' | 'inactive')`, `UNIQUE NULLS NOT DISTINCT (user_id, tenant_id, funcion)`).
- Creados índices (`idx_acad_staff_members_user_id`, `idx_acad_staff_members_tenant_id`, `idx_acad_staff_members_active_tenant_funcion`), trigger `trg_acad_staff_members_updated` (`handle_updated_at()`), `COMMENT ON TABLE`, `REVOKE ALL FROM anon` y 4 políticas RLS de conjunto (`select`, `insert`, `update`, `delete`).
- Corregido `s.admin@qawaylab.com` (`e478979a-2c16-49a7-892c-4208b95b4031`) en `acad_profiles` a `role = 'admin', cargo = 'staff'`.
- Backfill idempotente ejecutado desde `core_tenant_memberships`, `acad_courses.instructor_id` y `acad_profiles`.

### Verificación literal en Postgres (`execute_sql`)
- `acad_staff_members` (`relrowsecurity: true`):
  - `staff / active`: `5`
  - `teacher / active`: `11`
- `acad_profiles` para `e478979a-2c16-49a7-892c-4208b95b4031`: `role = 'admin'`, `cargo = 'staff'`.

---

## 2. Frontend y Servicios (`3-academy/src/`)

- **`lib/services/permissions.ts`**: `getRolePermissions(tenantId)` y `getPermissionsForRole(role, tenantId)` fusionan defaults globales (`tenant_id IS NULL`) + overrides por empresa; `updatePermission` usa `select-then-update/insert` evitando `42P10`.
- **`hooks/useAcademyPermissions.ts`**: usa `tenantId` en `getPermissionsForRole(role, tenantId)` y clave de caché `acad_perms:${tenantId || 'global'}:${role}`.
- **`lib/types.ts` y `contexts/AuthContext.tsx`**: lee `cargo` de `acad_profiles` y lo deriva al auto-aprovisionar.
- **`pages/admin/Users.tsx` y `pages/admin/TeacherPerformance.tsx`**: consumen `acad_staff_members` y persisten la función en esa tabla (`onConflict: 'user_id,tenant_id,funcion'`) al crear personal/docentes/estudiantes.

---

## 3. Segunda pasada — **[EJECUTADO Y VALIDADO — 2026-12-17]**

Migración: `supabase/migrations/20261217110000_acad_security_and_redundancy_fixes.sql`.

- Corrige `acad_profiles_guard()` y `core_tenant_memberships_role_guard()`: dentro de `SECURITY DEFINER`, `current_user` es el owner (`postgres`), por lo que `current_user IN ('postgres','supabase_admin')` hacía que el guard siempre diera privilegio. Se cambia a `auth.uid() IS NULL AND session_user IN (...)`.
- `acad_role_permissions`: la política SELECT ocultaba filas `enabled = false` (un override por tenant que desactiva no podía leerse); además editor/teacher podía escribir la matriz. Se restringe escritura a admin de tenant/plataforma y se cambia el índice de expresión por `UNIQUE NULLS NOT DISTINCT (tenant_id, role, permission_key)`.
- `acad_staff_members`: FK `user_id` pasa de `auth.users` a `core_users`; INSERT/UPDATE por admin de tenant exigen membresía `active`/`invited` del usuario en el tenant; se limpia la fila huérfana de `s.admin` en `ac163...` (sin membresía).
- Funciones de Academy migradas de vistas legacy (`users`, `tenant_memberships`, `user_app_roles`, `app_catalog`) a tablas `core_*`/`hub_app_catalog_c`.
- Redundancia: se eliminan de `acad_profiles` las columnas `cargo`, `email`, `full_name`, `avatar_url`. La identidad vive solo en `core_users`; la función operativa por empresa en `acad_staff_members.funcion`; `acad_profiles` conserva `role` (rol granular de Academy) y `bio`. Código Academy actualizado y `tsc --noEmit` OK.
- **Estado:** Ejecutada en Supabase Central (`qrusdsqgygfolxfrafyd`) vía `apply_migration` (`{"success":true}`) y validada:
  - `acad_profiles` columnas actuales: `id`, `bio`, `role`, `created_at`, `updated_at`.
  - `acad_staff_members` tras limpiar fila huérfana: `staff / active: 5`, `teacher / active: 10`.
  - `acad_role_permissions_tenant_role_perm_key`: `UNIQUE NULLS NOT DISTINCT (tenant_id, role, permission_key)`.
  - `tsc --noEmit` en `3-academy`: exit code `0`.

---

## 4. Tercera pasada — **[EJECUTADO Y VALIDADO — 2026-12-17]**

Migración: `supabase/migrations/20261217120000_fix_role_guard_supabase_auth_admin.sql`.

- Se agrega `'supabase_auth_admin'` a `session_user IN ('postgres', 'supabase_admin', 'supabase_auth_admin')` dentro de `v_uid IS NULL AND ...` en `public.core_tenant_memberships_role_guard()` y `public.acad_profiles_guard()`, conservando intacto el resto del cuerpo de ambas funciones.
- **Estado:** Ejecutada en Supabase Central (`qrusdsqgygfolxfrafyd`) vía `apply_migration` (`{"success":true}`) y verificada con `pg_get_functiondef(...)`.
- **Limpieza:** Se eliminaron los 3 registros huérfanos del intento fallido de `Trento` (`32502424-f4e1-47bb-9aef-2c8fc400c1ae`).
- **Prueba negativa `42501` (transacción con `ROLLBACK` bajo `SET LOCAL ROLE authenticated`):**
  - Usuario `student` (`afca6239-473a-4cb6-905c-b9ed7171b536`, `alumno1.e2e@academia-e2e-qaway.qaway.local`):
    - `UPDATE public.acad_profiles SET role = 'admin'` → **`42501`** (`acad_profiles: no puedes cambiar tu propio rol ni roles fuera de tu tenant`).
    - `UPDATE public.core_tenant_memberships SET role = 'admin'` → bloqueado por RLS (`0` filas afectadas).
  - Usuario `tenant_admin` (no `platform_admin`, tenant `ac163520-ed4a-41ce-a7c8-6cf7fbb9fd0c`):
    - `UPDATE public.core_tenant_memberships SET role = 'admin'` sobre `afca6239-473a-4cb6-905c-b9ed7171b536` → **`42501`** (`core_tenant_memberships: solo platform_admin o service_role puede asignar o revocar role=admin`).
