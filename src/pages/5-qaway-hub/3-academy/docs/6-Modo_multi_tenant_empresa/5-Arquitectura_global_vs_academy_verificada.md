# 5. Arquitectura Global vs. Academy (Verificada en Código y SQL)

**Fecha:** 2026-12-13  
**Alcance:** `src/pages/5-qaway-hub/3-academy/` y su integración con el Hub Global (`0-panel`, `supabase/functions/`, `supabase/migrations/`).  
**Principio rector:** **No reinventar la rueda ni forzar tablas nuevas.** La creación de empresas (tenants), membresías, usuarios y roles por aplicación viven en las tablas globales del Hub; Academy solo mantiene las tablas propias de su dominio educativo.

---

## 1. Qué viene de Configuración Global del Hub (NO duplicar)

Verificado directamente en `supabase/migrations/`, `supabase/functions/invite-user/index.ts`, `src/pages/5-qaway-hub/0-panel/HubPanelPage.jsx` y `src/pages/5-qaway-hub/3-academy/src/components/common/PlatformAdminTopControls.tsx`:

| Responsabilidad | Tabla / Función Global | Quién la administra | Uso en Academy |
|---|---|---|---|
| Empresas / Tenants | `public.tenants` (`id`, `name`, `client_code`, `status`) | Panel Global (`0-panel`) | Solo lectura para selector de tenant y FK `tenant_id`. |
| Suscripción de Academy por empresa | `public.app_catalog` (`slug = 'academia'`) + `public.tenant_app_subscriptions` | Panel Global (`0-panel`) | `PlatformAdminTopControls.tsx` filtra empresas con suscripción `active` a `academia`. |
| Identidad única de usuario | `auth.users` + `public.users` | Auth + Triggers globales | Fuente de identidad; nunca duplicar credenciales en Academy. |
| Pertenencia exclusiva a empresa | `public.tenant_memberships` (`user_id`, `tenant_id`, `role`, `status`) | `invite-user` / `admin-provision-user` | Regla vigente **`1 usuario = 1 empresa (tenant)`** (`docs/18-Bloqueo_invitacion_usuario_otro_tenant/`). |
| Rol específico en Academy | `public.user_app_roles` (`app_id` de `academia`, `tenant_id`, `role`) | `invite-user` / `acad_effective_role` | `20261211150000` ya resuelve `acad_effective_role(p_tenant_id)` desde `is_platform_admin()`, `tenant_memberships` y `user_app_roles`. |
| Alta / invitación de usuarios | Edge Functions `invite-user` y `admin-provision-user` | Backend Supabase | Bloquea cruce entre empresas devolviendo `status: 'belongs_to_other_tenant'`. |

---

## 2. Qué pertenece exclusivamente a Academy (`acad_*`)

Verificado en `supabase/migrations/20261211150000_academy_multitenant_schema_helpers.sql` y `20261211150100_academy_multitenant_rls.sql`:

- **Catálogo y contenido:** `acad_categories`, `acad_courses`, `acad_modules`, `acad_lessons` (`tenant_id IS NULL` = catálogo global público; `tenant_id = <uuid>` = privado de esa empresa).
- **Operación académica:** `acad_enrollments`, `acad_progress`, `acad_certificates`, `acad_payments` (el `tenant_id` se deriva siempre del curso, nunca del payload del cliente).
- **Permisos finos de UI:** `acad_role_permissions`.
- **Perfil educativo:** `acad_profiles` (solo datos de perfil académico; **no** debe usarse como autoridad de pertenencia empresarial frente a `tenant_memberships`).

---

## 3. Verificación real de flujos (Código actual vs. Reglas)

### A. Shell y navegación (`useUnifiedAcademyShell.tsx` y `Settings.tsx`)
- **Validado:** `ADMINISTRACIÓN` (`Resumen`, `Gestión de Cursos`) arriba, seguido de `DOCENCIA` y `APRENDIZAJE`.
- **Validado:** `Estudiantes`, `Docentes`, `Categorías` y `Permisos` integrados en `Configuración` (`/academy/app/panel/configuracion`) para `Admin` / `Soporte`, manteniendo compatibilidad de rutas directas `/admin/*`.

### B. Docentes (`src/pages/admin/Teachers.tsx`)
- **Ya corregido respecto a la auditoría del 12-11:** dejó de usar el RPC inexistente `admin_create_teacher` y ahora invoca `invite-user` (`tenant_id`, `role: 'editor'`, `app_slugs: ['academia']`) y actualiza `tenant_memberships`.
- **Brechas verificadas que aún quedan en `Teachers.tsx`:**
  1. `handleCreate` no maneja de forma explícita `data?.status === 'belongs_to_other_tenant'` para mostrar el aviso amigable de aislamiento (a diferencia de `PermisosTab.tsx` en Gestor de Proyectos).
  2. `loadTeachers` consulta `acad_profiles` filtrando `.in('role', ['teacher', 'editor'])` y `.eq('courses.tenant_id', tenantId)`. Si se invita un docente nuevo vía `invite-user` (que crea membresía `editor` en `tenant_memberships` / `user_app_roles`), la lista debería leer miembros del tenant desde `tenant_memberships` / `user_app_roles` en lugar de depender de `acad_profiles.role` y cursos previos.
  3. En vista global (`tenantId === null`), `loadTeachers` devuelve `[]` y `+ Nuevo Docente` lanza error `"No hay una empresa activa"`.

### C. Estudiantes y asignación de cursos (`src/pages/admin/Students.tsx` y `enrollments.ts`)
- **Brechas verificadas:**
  1. `admin/Students.tsx` consulta `acad_profiles` sin filtro de `tenant_id` / `tenant_memberships` (mezcla perfiles globales).
  2. `handleRoleChange` actualiza `acad_profiles.role` en lugar de `tenant_memberships` / `user_app_roles`.
  3. **No existe flujo de asignación manual de estudiantes a cursos:** en `enrollments.ts` solo existe `enrollStudent` vía `acad_enroll_after_payment` (autoinscripción por curso gratis o pago completado). Falta una acción administrativa (RPC `acad_admin_enroll_student` validando `acad_is_tenant_manager(course.tenant_id)` y que el alumno pertenezca al mismo tenant si el curso es privado) + UI en `Students.tsx` o `Courses.tsx`.

### D. Cursos (`src/pages/admin/Courses.tsx` y `src/lib/services/courses.ts`)
- **Brechas verificadas:**
  1. `createCourse` exige `tenantId` (`if (!tenantId) throw new Error(...)`), impidiendo crear cursos globales (`tenant_id = NULL`) cuando `Admin plataforma` está en `Qaway Lab (Global)`.
  2. `admin/Courses.tsx` (`loadAllCourses`) no filtra por `tenantId` en cliente (depende únicamente de RLS, lo que en `Admin plataforma` mezcla cursos globales y de empresas en la tabla).

---

## 4. Próximos pasos sin crear tablas innecesarias

1. **Estudiantes por tenant (`admin/Students.tsx`):** consultar miembros activos del tenant (`tenant_memberships` + `users` / `acad_profiles`) en vez de `acad_profiles` global; cuando `tenantId === null`, mostrar solo contexto global o selector explícito.
2. **Asignación manual de cursos a estudiantes del mismo tenant:** crear un único RPC `SECURITY DEFINER` (`acad_admin_enroll_student(p_student_id, p_course_id)`) que valide `acad_is_tenant_manager(v_course.tenant_id)` y `tenant_memberships` del estudiante cuando `v_course.tenant_id IS NOT NULL`, sin crear tablas nuevas (inserta/reactiva en `acad_enrollments`).
3. **Docentes (`admin/Teachers.tsx`):** leer docentes/editores desde `tenant_memberships` + `user_app_roles` (`academia`) para que aparezcan recién invitados incluso sin cursos creados, y mostrar mensaje claro ante `data?.status === 'belongs_to_other_tenant'`.
4. **Cursos (`admin/Courses.tsx` y `courses.ts`):** filtrar `loadAllCourses` por `tenantId` (global vs empresa) y definir explícitamente si `Admin plataforma` en `Qaway Lab (Global)` puede crear cursos globales (`tenant_id: null`).
