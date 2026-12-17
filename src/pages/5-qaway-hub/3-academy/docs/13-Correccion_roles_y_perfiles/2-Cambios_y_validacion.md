# 2. Cambios Aplicados y Validación — Corrección de Roles y Perfiles

**Fecha:** 2026-12-16  
**Rama:** `main-web`  
**Estado SQL:** **[EJECUTADO Y VALIDADO — 2026-12-16]**

---

## 1. Base de Datos (Supabase Central `qrusdsqgygfolxfrafyd`)

- Migración registrada en: `supabase/migrations/20261216183000_acad_roles_and_membership_guard.sql`.
- Cambios ejecutados:
  1. Trigger anti-escalamiento `trg_core_tenant_memberships_role_guard` (`core_tenant_memberships_role_guard()`): bloquea (`42501`) que cualquier usuario distinto de `platform_admin` o `service_role` asigne o revoque `role = 'admin'`.
  2. Actualización de `acad_profiles_guard()` y políticas `acad_profiles_insert` / `acad_profiles_update`: habilita a `is_tenant_admin()` sobre miembros activos de su propio tenant, manteniendo el bloqueo contra auto-escalamiento (`42501`).
  3. Limpieza de datos: `Admin Tenant E2E` corregido a `role = 'admin'` en `core_tenant_memberships` y los 6 registros de `acad_profiles` normalizados (`3` `admin`, `2` `teacher`, `1` `student`).
- Resultado de verificación `SELECT` posterior:
  - `admin_tenant_membership_role`: `"admin"`
  - `acad_profiles_roles`: 3 `admin`, 2 `teacher`, 1 `student`
  - `active_triggers`: `trg_acad_profiles_guard` (`acad_profiles`) y `trg_core_tenant_memberships_role_guard` (`core_tenant_memberships`)

---

## 2. Frontend (`src/pages/5-qaway-hub/3-academy/src/`)

1. **`pages/admin/Users.tsx`**:
   - Separación en 2 pestañas (`Equipo / Staff` y `Alumnos`).
   - En `Alumnos`, se eliminó la columna y desplegable `Cambiar rol`.
   - En `Equipo / Staff`, `Admin` solo es visible/editable para `isPlatformAdmin`; `handleRoleChange` sincroniza `core_tenant_memberships`, `core_user_app_roles` (`academia`) y `acad_profiles`.
   - En modal `+ Nuevo Usuario`, se separa el tipo de usuario (**Alumno** vs **Equipo / Staff**).
2. **`pages/admin/Permissions.tsx`**:
   - Se retiró `student` (`Alumno`) de `ROLE_CONFIG` y `DEFAULT_ROLE_PERMISSIONS`; la matriz quedó exclusiva para **Equipo / Staff** (`Administrador`, `Docente`, `Editor`, `Soporte`).
3. **`pages/admin/TeacherPerformance.tsx`**:
   - `mode === 'teacher'` (`/admin/docentes`): excluye usuarios cuyo único rol sea `admin` (sin rol docente ni cursos como `instructor_id`).
   - `mode === 'student'` (`/admin/alumnos`): excluye usuarios de staff (`admin` / `editor`) del padrón de Alumnos.
4. **`contexts/AuthContext.tsx`**:
   - `resolveRole` prioriza `core_user_app_roles` (`academia`) y `core_tenant_memberships`, usando `acad_profiles.role` únicamente para distinguir `teacher | editor | support` cuando el acceso base es `editor`.

---

## 3. Validación Técnica

- `node_modules\.bin\tsc.cmd --noEmit -p src/pages/5-qaway-hub/3-academy/tsconfig.json`: **exit code 0** (sin errores).
