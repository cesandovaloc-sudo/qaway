# 2. Cambios Aplicados, SQL Acreditados y Validación

**Fecha:** 2026-12-16  
**Rama:** `main-web`  
**Commit base:** `d17fff65` (`feat(academy): estandariza modulos admin, alumnos, banners y vistas`)

---

## 1. Cambios de UI y Arquitectura en Academy (`src/pages/5-qaway-hub/3-academy/src/`)

1. **Separación de Alumnos y Usuarios reutilizando estándar de Docentes por props:**
   - `pages/admin/TeacherPerformance.tsx`: parametrizado como `PersonPerformanceView` (`mode="teacher" | "student"`).
   - `pages/admin/TeacherDetail.tsx`: parametrizado como `PersonDetailView` (`mode="teacher" | "student"`). En modo alumno muestra `Resumen de aprendizaje` compacto con iconos de marca, `Estado académico`, `Actividad reciente` (`acad_progress`), modal real `+ Asignar curso` (`adminEnrollStudent`, sin `window.prompt`), y la pestaña `Planes y suscripciones` (`hub_subscriptions` + `hub_subscription_plans_c` + `acad_payments`).
   - `pages/admin/Users.tsx`: módulo dedicado con `UsersManagementView({ embedded })`, búsqueda sin icono pisado, `min-w-0`, habilitar/deshabilitar acceso (`active` / `suspended`), resetear clave y sincronización `core_tenant_memberships` + `acad_profiles`.
2. **Roles y Permisos (`pages/admin/Permissions.tsx`) + Categorías (`pages/admin/Categories.tsx`):**
   - `Permissions.tsx`: 2 pestañas (`Matriz de Permisos` y `Usuarios y Accesos`), toggles optimistas y `Restablecer matriz` con `AcademyConfirmModal`.
   - `Categories.tsx`: retiradas migajas de pan y `font-mono` en `Slug`; conteo real de cursos por categoría en `Promise.all` reactivo a `[tenantId]`.
3. **Piloto de 3 vistas (`AcademyViewModeToggle.tsx`) en `pages/admin/Courses.tsx`:**
   - Selector `Tabla | Cuadrícula | Lista` reutilizable, iniciando en `table`.
4. **Estandarización de Banners:**
   - Banner oficial (`banner-mis-cursos.webp`, título dentro y botones reales debajo, sin píldora `Mi aprendizaje | Vista previa`) en `student/Panel.tsx`, `student/MyCourses.tsx`, `student/ExploreCourses.tsx`, `student/LearningPaths.tsx`, `student/Certificates.tsx`, `student/Resources.tsx`, `admin/Dashboard.tsx` y `teacher/Dashboard.tsx`.
   - `teacher/Courses.tsx` y todas las vistas operativas de gestión quedan con cabecera limpia sin banner.
5. **Aislamiento multi-tenant y caché en Frontend (P1):**
   - `pages/admin/Dashboard.tsx`: `core_users` en Global (`tenantId === null`) y filtro por `tenantId` en `acad_submissions` y `acad_progress`.
   - `lib/services/enrollments.ts`, `lessons.ts`, `resources.ts`, `courses.ts`, `categories.ts` y `pages/student/Settings.tsx`: filtros `tenant_id` en consulta, claves de caché con `tenantId`, eliminación de fallback silencioso a caché vieja, manejo de `23505` en categorías y validación de error en `remove()` de `avatars`.

---

## 2. Migraciones SQL ejecutadas en Supabase Central (`qrusdsqgygfolxfrafyd`)

1. **[EJECUTADO Y VALIDADO — 2026-12-15]** **RLS Admin en `hub_subscriptions` y seed E2E (`Academia E2E Qaway`):**
   - Política `subscriptions_select_tenant_manager` en `public.hub_subscriptions` (`is_platform_admin() OR acad_is_tenant_manager(tenant_id)`).
   - Suscripciones de prueba para `Alumno Tres E2E` (`active` + `cancelled`) y pago `approved` en `acad_payments`.
   - Resultado en SQL Editor: `Success. No rows returned`.

2. **[EJECUTADO Y VALIDADO — 2026-12-15]** **Índice único por tenant en `acad_categories`:**
   - Eliminado constraint global `acad_categories_slug_key` y creado `acad_categories_tenant_slug_uidx` sobre `(COALESCE(tenant_id, '00000000-0000-0000-0000-000000000000'::uuid), slug)`.
   - Resultado en SQL Editor: `Success. No rows returned`.

3. **[EJECUTADO Y VALIDADO — 2026-12-16]** **Migración P0 (`S-02` & `S-07`) — Aislamiento multi-tenant RLS y Storage privado:**
   - Funciones `public.acad_is_tenant_manager(uuid)` y `public.acad_can_manage_course(uuid)` basadas en `core_tenant_memberships` (`status = 'active'`, `role IN ('admin', 'editor')`).
   - Reemplazadas políticas globales `*_write` / `*_select` / `*_update` en `acad_courses`, `acad_modules`, `acad_lessons`, `acad_tasks`, `acad_quizzes`, `acad_quiz_questions`, `acad_resources`, `acad_submissions`, `acad_progress` y `acad_profiles`.
   - Creado bucket privado `acad_resources` con políticas autenticadas y eliminada política pública `resources_public_insert` en `storage.objects`.
   - Resultado en SQL Editor: `Success. No rows returned`.

---

## 3. Validación técnica

- `npx tsc --noEmit` en `src/pages/5-qaway-hub/3-academy`: **exit code 0** (0 errores).
- Hook `.agents/hooks/2-guard-ui-layout.mjs`: **0** ocurrencias nuevas de `text-[9px|10px|11px]` o `text-xs` fuera de `.badge`, **0** diálogos nativos (`alert`/`confirm`/`prompt`).
