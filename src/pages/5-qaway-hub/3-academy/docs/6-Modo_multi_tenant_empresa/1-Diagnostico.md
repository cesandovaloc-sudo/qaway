# 1. Diagnóstico — Activación de Modo Multi-Tenant (Empresa) y Puesta a Punto Operativa

**Fecha:** 2026-12-11  
**Módulo:** `src/pages/5-qaway-hub/3-academy/`  
**Referencia multi-tenant del Hub:** `src/pages/5-qaway-hub/4-gestor_proyectos/src/services/contextoSesion.ts`, `gpPermisosService.ts` y `0-panel/HubPanelPage.jsx`.  
**Estado:** Diagnóstico técnico basado en código y migraciones reales de Supabase Central (`qrusdsqgygfolxfrafyd`).

---

## 1. Situación real de la base de datos en Supabase Central

Según las migraciones ejecutadas en `supabase/migrations/`:
- `20261206111000_unify_academy_acad_schema.sql` unificó las 20 tablas `acad_*` desde el proyecto standalone histórico (`3-academy/supabase/migrations/`).
- **Tablas que YA tienen `tenant_id`:**
  - `public.acad_courses.tenant_id` (`uuid REFERENCES public.tenants(id) ON DELETE SET NULL`, línea 28)
  - `public.acad_enrollments.tenant_id` (`uuid REFERENCES public.tenants(id) ON DELETE SET NULL`, línea 114)
- **Tablas que NO tienen `tenant_id` todavía:**
  - `acad_payments`, `acad_certificates`, `acad_categories`, `acad_learning_paths`, `acad_profiles`, `acad_role_permissions`.
- **Política pública vigente (`20261211132500_fix_acad_anon_catalog_rls.sql`):**
  - `acad_courses_anon_read` permite leer cualquier curso con `status = 'published'`, **sin filtrar `tenant_id IS NULL`**. Si una empresa crea un curso privado publicado hoy, quedaría visible en el catálogo público anónimo (`/academy/app/cursos`).

---

## 2. Situación real del frontend (`3-academy/src/`)

1. **Cero referencias a `tenant_id`:** una búsqueda en todo `3-academy/src/` arroja **0 ocurrencias** de `tenant_id`.
2. **Selector de marca desconectado de los datos:** `PlatformAdminTopControls.tsx` lee y escribe `sessionStorage['qaway.scopedTenant']` (`{ id, name }`), pero ningún servicio (`courses.ts`, `enrollments.ts`, `payments.ts`, `certificates.ts`) ni pantalla (`Dashboard.tsx`, `Courses.tsx`, `Students.tsx`, `Payments.tsx`) lee ese contexto ni lo pasa como filtro.
3. **Identidad y roles desalineados con el Hub:**
   - `AuthContext.tsx` lee el rol desde `acad_profiles.role` (global por usuario) + `public.users.is_platform_admin`.
   - En `/hub/panel` (`HubSuperUsersModule.jsx`), al crear un usuario se asigna empresa (`tenant_id`), aplicación (`academia`) y rol en `public.user_app_roles`, pero Academy todavía no consulta `user_app_roles` ni `tenant_memberships` por `tenant_id`.
   - Resultado: crear un docente desde `/hub/panel` no le da automáticamente rol `teacher` en Academy si no se cambia manualmente después en `acad_profiles`.

---

## 3. Brechas adicionales para dejar Academy óptima en producción

Además del aislamiento multi-tenant, existen brechas concretas ya documentadas en auditorías previas que deben cerrarse en el mismo ciclo operativo:

1. **Limpieza de datos temporales de revisión** (`docs/2-Rediseno_Panel_y_Certificaciones/3-Cambios_y_validacion.md`):
   - Retirar las 6 filas de prueba en `acad_progress` y 2 certificados temporales en `acad_certificates` de `s.admin@qawaylab.com`.
2. **Validación de borde con Zod (R-11)** (`docs/3-Auditoria_rendimiento_video_y_reglas/8-Auditoria-cumplimiento-seguridad.md`):
   - `3-academy/src/validations/` aún no existe; falta validar payloads de creación/edición de cursos, pagos y formularios antes de enviar a Supabase.
3. **Resolución de caché al cambiar de empresa:**
   - `queryCache.ts` usa claves como `courses:...` o `enrollments:...` sin prefijo de `tenantId`. Al cambiar de marca en `PlatformAdminTopControls`, es obligatorio incluir `tenantId` en la clave de caché e invalidar al cambiar `qaway.scopedTenant`.
4. **Convivencia Catálogo Público Global vs. Campus Privado por Empresa:**
   - `tenant_id IS NULL` → Cursos públicos de **Qaway Academy** (visibles en `/academy/app/cursos` y para clientes sin empresa privada).
   - `tenant_id = <uuid>` → Cursos privados exclusivos de esa **empresa/tenant** (invisibles para `anon` y para otros tenants).
