# 2. Plan de Acción — Academy Multi-Tenant (Empresa) y Puesta a Punto

**Fecha:** 2026-12-11  
**Prerrequisitos obligatorios antes de editar:**
1. `AGENTS.md` en la raíz del repo.
2. `docs/3-Auditoria_rendimiento_video_y_reglas/8-Auditoria-cumplimiento-seguridad.md`.
3. `docs/6-Modo_multi_tenant_empresa/1-Diagnostico.md`.

---

## Reglas e invariantes

- **No tocar V1 del reproductor:** `Lesson.tsx`, `LessonLayout.tsx`, `useVideoProgress.ts`, `progress.ts`.
- **No debilitar seguridad de BD:** mantener `acad_profiles_guard`, `acad_can_access_course_material` y las 3 pruebas negativas de `8-Auditoria-cumplimiento-seguridad.md`.
- **SQL primero en borrador:** preparar cada migración en `docs/6-Modo_multi_tenant_empresa/sql/` antes de aplicarla y moverla a `supabase/migrations/` marcada como `[EJECUTADO Y VALIDADO]`.
- **Validación:** `npm run typecheck` y `npx tsc --noEmit -p src/pages/5-qaway-hub/3-academy/tsconfig.json` tras cada fase (prohibido `npm run build`).

---

## Fase 1 — Esquema Multi-Tenant y RLS en Supabase Central (SQL borrador → migración)

1. **Completar columna `tenant_id` e índices:**
   - Agregar `tenant_id uuid REFERENCES public.tenants(id) ON DELETE SET NULL` a `acad_payments` y `acad_certificates` (y evaluar `acad_categories` si las empresas tendrán categorías propias; `NULL` = global).
   - Crear índices: `idx_acad_courses_tenant`, `idx_acad_enrollments_tenant`, `idx_acad_payments_tenant`, `idx_acad_certificates_tenant`.
2. **Separar catálogo público global vs. cursos privados de empresa en RLS:**
   - `acad_courses_anon_read`: `status = 'published' AND tenant_id IS NULL`.
   - `acad_courses_auth_read`: `(status = 'published' AND tenant_id IS NULL) OR public.acad_user_in_tenant(tenant_id) OR instructor_id = auth.uid() OR public.acad_is_admin()`.
   - Actualizar `acad_modules_anon_read` / `acad_lessons_anon_read` para exigir `c.tenant_id IS NULL` en `anon`.
   - Actualizar `acad_enrollments`, `acad_payments`, `acad_certificates` para aislar lecturas/escrituras de admin de tenant por `tenant_id`.
3. **Sincronización de rol con `public.user_app_roles`:**
   - Permitir que un usuario invitado desde `/hub/panel` con `app_slug = 'academia'` y rol `admin` / `editor` / `teacher` reciba automáticamente su rol efectivo en Academy sin edición manual doble.
4. **Ejecutar pruebas negativas** (las 3 de `8-Auditoria-cumplimiento-seguridad.md` + prueba negativa cruzada entre Tenant A y Tenant B).

---

## Fase 2 — Contexto Multi-Tenant en Frontend (`3-academy/src/`)

1. **Crear `src/contexts/TenantContext.tsx` (o integrar en `AuthContext.tsx`):**
   - Para **Admin de plataforma** (`isPlatformAdmin`): lee `sessionStorage['qaway.scopedTenant']` (`null` = Vista Global Qaway Lab; `{ id, name }` = empresa seleccionada). Escucha evento custom `qaway:tenant-changed` emitido por `PlatformAdminTopControls.tsx` e invalida `queryCache` al cambiar.
   - Para **usuario de empresa**: resuelve su `tenant_id` activo desde `public.users.tenant_id` / `public.tenant_memberships` / `public.user_app_roles` (`app_slug = 'academia'`).
2. **Propagar `tenantId` a los servicios y caché:**
   - Incluir `tenantId || 'global'` en todas las claves de `queryCache.ts`.
   - `courses.ts`, `enrollments.ts`, `payments.ts`, `certificates.ts`: filtrar por `tenant_id` cuando exista contexto de empresa (y en catálogo público `/academy/app/cursos` mostrar únicamente `tenant_id IS NULL`).
   - `CourseNew.tsx` y `CourseEdit.tsx`: asignar `tenant_id` del contexto activo al crear/editar cursos.
   - `admin/Dashboard.tsx`, `admin/Courses.tsx`, `admin/Students.tsx`, `admin/Payments.tsx`: respetar `scopedTenant` para mostrar métricas y registros de la empresa seleccionada (o global cuando `scopedTenant === null`).

---

## Fase 3 — Validación de borde (Zod R-11) y Limpieza Operativa

1. **Crear `src/validations/`** usando `zod` (ya instalado en `1-qawaylab-web/package.json`) para validar esquemas de entrada en creación/edición de cursos, pagos manuales y perfil antes de enviar a Supabase.
2. **Limpiar datos temporales de prueba** en Supabase Central según el script documentado en `docs/2-Rediseno_Panel_y_Certificaciones/3-Cambios_y_validacion.md` (progreso y certificados temporales de `s.admin@qawaylab.com`).
3. **Verificación integral:**
   - `npm run typecheck` y `npx tsc --noEmit -p src/pages/5-qaway-hub/3-academy/tsconfig.json` en verde.
   - Registrar `3-Cambios_y_validacion.md` en `docs/6-Modo_multi_tenant_empresa/` y actualizar `docs/0-INDICE-Y-BITACORA.md`.
