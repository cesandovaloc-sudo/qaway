# Resultados y Evidencias E2E — Qaway Academy (Playwright CLI + Multi-Tenant)

- **Fecha de ejecución:** 2026-12-14
- **Entorno:** `http://localhost:4100` (`playwright-cli` con sesiones aisladas `default`, `tenant-admin`, `docente1`, `alumno1`)
- **Tenant de prueba creado:** **Academia E2E Qaway** (`slug: academia-e2e-qaway`, app `academia` activa, plan `basico`)
- **Cuentas creadas y probadas (desde el tenant):**
  - Admin del tenant: `71234567@academia-e2e-qaway.qaway.local` (`Admin Tenant E2E`)
  - 3 Docentes (`editor`): `docente1.e2e@academia-e2e-qaway.qaway.local`, `docente2.e2e@...`, `docente3.e2e@...`
  - 3 Estudiantes (`viewer`): `alumno1.e2e@academia-e2e-qaway.qaway.local`, `alumno2.e2e@...`, `alumno3.e2e@...`
- **Curso de prueba publicado:** `Curso E2E Qaway Academy` (`id: 4a0d0251-359f-45e7-afac-1c7a1e593fb3`, `slug: curso-e2e-qaway-academy`), con `Módulo 1: Fundamentos E2E`, 2 lecciones publicadas con video YouTube (`M7lc1UVf-VE`), `Tarea 1: Entrega E2E` y Quiz de 1 pregunta (`100%` aprobado).

---

## 1. Hallazgos reales detectados y corregidos durante la ejecución E2E

### A. Código Frontend (`0-panel/` y `3-academy/`)
1. **Falta de `Qaway Academy` (`academia`) en alta de tenants (`0-panel`):**
   - `0-panel/components/NewTenantModal.jsx` (`HUB_APP_OPTIONS`) y `0-panel/src/config/routes.js` (`TENANT_APP_ROUTES`) no incluían `academia`.
   - **Fix:** Agregado `{ slug: "academia", label: "Qaway Academy", route: tenantAppRoute("academia") }` y ruta `/academy/app/admin` (con autorización explícita del usuario).
2. **Administrador de tenant y primer login tratados como `Estudiante` (`3-academy`):**
   - `AuthContext.tsx` mapeaba `membership.role === 'admin'` (`core_tenant_memberships`) a `'teacher'` y no consideraba `centralUser.role` (`core_users`) ni sobrescribía el `'student'` forzado por `trg_acad_profiles_guard` en el primer login (`created.role`).
   - `useUnifiedAcademyShell.tsx`, `UserMenu.tsx` y `Settings.tsx` no distinguían `profile.role === 'admin'` (Admin de tenant → `Administrador`) frente a `isPlatformAdmin` (`Admin plataforma`).
   - **Fix:** Corregido mapeo en `AuthContext.tsx`, `useUnifiedAcademyShell.tsx`, `UserMenu.tsx` y `Settings.tsx`.
3. **400 Bad Request en `acad_certificates` (`certificates.ts`):**
   - `.is('tenant_id', getScopedTenantId())` generaba `tenant_id=is.<uuid>` en PostgREST.
   - **Fix:** Reemplazado por `.filter('tenant_id', getScopedTenantId() ? 'eq' : 'is', getScopedTenantId())`.
4. **Error `PGRST200` en Docentes y falta de alta de Estudiantes (`Teachers.tsx`, `Students.tsx`):**
   - `Teachers.tsx` usaba join inválido `user:users(id, full_name)` sobre `core_tenant_memberships` (consultado vía vista legacy `tenant_memberships`) e invocaba `invite-user` (sin contraseña).
   - `Students.tsx` no tenía botón `+ Nuevo Estudiante` ni leía `core_users` (vista `users`) para usuarios recién creados sin `acad_profiles`.
   - **Fix:** Consulta desacoplada a `core_users` + `acad_courses` en `Teachers.tsx`, uso de `admin-provision-user` en ambos, y modal `+ Nuevo Estudiante` en `Students.tsx`. Todo `.from(...)` en `3-academy` y `0-panel` ya apunta directo a `core_*` y `hub_*` (sin depender de las vistas temporales).
5. **Error `PGRST108` en carga de quizzes (`quizzes.ts`):**
   - `.order('sort_order', { foreignTable: 'quiz_questions' })` apuntaba al nombre antiguo en lugar del alias `questions`.
   - **Fix:** Actualizado a `foreignTable: 'questions'`.
6. **Ausencia de creación y entrega de tareas + Quiz en lecciones tipo `video` (`CourseManage.tsx`, `LessonV2.tsx`):**
   - No había editor de `acad_tasks` en `CourseManage.tsx`, ni renderizado de `acad_tasks` / `QuizPlayer` en `LessonV2.tsx` cuando `lesson.type === 'video'`.
   - **Fix:** Creados `src/components/teacher/TaskEditor.tsx`, `src/components/student/TaskSubmitter.tsx`, helpers `createLessonTask` / `deleteLessonTask` en `tasks.ts`, e integrados en `CourseManage.tsx` y `LessonV2.tsx`.

### B. Base de datos Supabase Central (migraciones ejecutadas y acreditadas)
1. **`supabase/migrations/20261214111600_sync_tenant_memberships_handle_new_user.sql`** — **[EJECUTADO Y VALIDADO] 2026-12-14 (`Success. No rows returned`)**:
   - `handle_new_user()` ahora inserta también en `public.core_tenant_memberships` (ejecutada antes de `20261214170000` sobre `public.tenant_memberships`, hoy renombrada a `core_tenant_memberships` con `VIEW` temporal) (`status = 'active'`) al consumir `core_user_invites` (antes `user_invites`), más backfill de usuarios existentes con `tenant_id`.
2. **`supabase/migrations/20261214113200_acad_quizzes_tasks_tenant_rls.sql`** — **[EJECUTADO Y VALIDADO] 2026-12-14 (`Success. No rows returned`)**:
   - `acad_is_teacher_or_admin()` ahora reconoce membresías activas de tenant (`admin` / `editor`), y se añadieron políticas de escritura multi-tenant en `acad_quizzes`, `acad_quiz_questions` y `acad_tasks` usando `acad_can_manage_course(m.course_id)`.

---

## 2. Cobertura por bloque y evidencias (`evidencias/`)

| Bloque | Alcance verificado | Consola | Capturas |
|---|---|---|---|
| **A — Admin / Tenant** | Creación de tenant en `/hub/panel/empresas`, login admin tenant + cambio obligatorio de clave, `/academy/app/admin`, `/academy/app/admin/cursos`, las 9 secciones de `Configuración`, alta de 3 docentes y 3 estudiantes, creación y publicación de curso/módulo/2 lecciones/video YouTube/quiz/tarea, inscripción de los 3 alumnos vía `acad_admin_enroll_student` y verificación en `/academy/app/docente/alumnos`. | 0 errores tras fixes | `A03-tenant-admin-panel.png`, `A04-admin-cursos.png`, `A05-configuracion.png`, `A06-config-docentes.png`, `A07-config-estudiantes.png`, `A08-curso-creado.png`, `A09-curso-curriculum-quiz.png`, `A10-tareas-lista.png`, `A11-docente-contenido.png`, `A12-docente-alumnos.png` |
| **B — Modo Docente** | Login `docente1.e2e`, shell `ACADEMY · Docente` (sin sección `ADMINISTRACIÓN`), redirección al intentar entrar a `/academy/app/admin`, vistas de docencia, y revisión/calificación (`Aprobado` + retroalimentación `"Excelente entrega E2E."`) en `/academy/app/docente/tareas`. | 0 errores | `B01-docente-panel.png`, `B02-docente-cursos.png`, `B03-docente-califica-tarea.png` |
| **C — Modo Estudiante** | Login `alumno1.e2e`, shell `ACADEMY · Estudiante`, redirección de `/academy/app/admin` y `/academy/app/docente`, recorrido de `Inicio`, `Mis Cursos`, `Explorar Cursos`, `Rutas`, `Certificaciones`, `Recursos`, `Configuración`; reproducción de YouTube en `LessonV2` (Lección 1 y Lección 2 sin spinner colgado), envío de `Tarea 1: Entrega E2E` y aprobación de Quiz (`100%` — `¡Aprobado!`). | 0 errores | `C01-alumno-panel.png`, `C02-alumno-mis-cursos.png`, `C03-alumno-explorar.png`, `C04-lessonv2-video-tarea.png`, `C05-lessonv2-quiz.png`, `C06-alumno-tarea-aprobada.png` |
| **D — Responsive y aislamiento** | Verificación de retroalimentación aprobada en vista estudiante, aislamiento de catálogo del tenant en `Explorar Cursos`, y pruebas en `375x812` y `768x1024`. | 0 errores | `D01-mobile-375.png`, `D02-tablet-768.png` |

---

## 3. Hallazgos menores / estado de cierre
1. **Bucket de Storage `acad_resources`:** en la corrida inicial `POST .../storage/v1/object/acad_resources/...` devolvió `400 Bucket not found`. Se preparó el borrador SQL [create_acad_resources_bucket_draft.sql](sql/create_acad_resources_bucket_draft.sql) (`public = false` + políticas RLS `acad_can_access_course_material` / `acad_can_manage_course`) pendiente únicamente de ejecución en Supabase Central.
2. **Tipografía/copy menor (`"lecciónes"` → `"lecciones"`):** **Corregido** en `teacher/Courses.tsx`, `teacher/Content.tsx` y `student/LessonV2.tsx`.
3. **Warning React `key` en `TeacherContent` (`/academy/app/docente/contenido`):** **Corregido** reemplazando los fragmentos `<>` sin `key` por `<Fragment key={...}>` en `teacher/Content.tsx`.
4. **Certificado / verificación pública (`/academy/verificar/:code`):** único punto funcional abierto porque requiere reproducción continua de video hasta el umbral de completado en YouTube (100% del curso).

---

## 4. Validación técnica final
- `npm run typecheck` (raíz): **0 errores**
- `npx tsc --noEmit -p src/pages/5-qaway-hub/3-academy/tsconfig.json`: **0 errores**
- `git diff --check`: **0 errores**
- `npm run build`: **No ejecutado** (prohibido por `AGENTS.md`)

---

## 5. Impacto transversal (Hub, BD compartida y otras apps)

> **Nota sobre nombres de tablas actuales (`docs/21-Auditoria_tablas_globales/`, migración `20261214170000`):** las tablas globales base ya fueron renombradas a `core_*` y `hub_*` (`core_users`, `core_tenants`, `core_tenant_memberships`, `core_user_app_roles`, `core_user_invites`, `hub_customers`, `hub_app_catalog_c`, `hub_tenant_app_subscriptions`, etc.). Los nombres antiguos (`users`, `tenant_memberships`, `user_app_roles`, `user_invites`) permanecen únicamente como `VIEW`s de compatibilidad temporal (`security_invoker = true`). Toda consulta nueva en apps debe apuntar a `core_*` / `hub_*`.

1. **Trigger compartido `public.handle_new_user()` → `public.core_tenant_memberships` (`20261214111600_sync_tenant_memberships_handle_new_user.sql`):**
   - **Estado:** **Ya corregido en BD compartida.**
   - **Alcance:** BD compartida de todo el ecosistema Qaway Hub (GP2, CRM, Inventario, Agenda, Blog, Academy).
   - **Causa:** `handle_new_user()` creaba `public.core_users` y `public.core_user_app_roles` al consumir `core_user_invites`, pero omitía insertar la fila activa en `public.core_tenant_memberships`. Cualquier app o política RLS que dependa de `core_tenant_memberships` dejaba invisibles a los usuarios provisionados vía `NewTenantModal` o `admin-provision-user`.
2. **Join PostgREST `core_tenant_memberships` → `core_users` (`400 PGRST200`):**
   - **Estado:** **Aún puede afectar a otras apps del Hub.**
   - **Alcance:** cualquier módulo del Hub que consulte `core_tenant_memberships`.
   - **Regla verificada:** `core_tenant_memberships.user_id` tiene FK hacia `auth.users(id)`, no hacia `public.core_users(id)`. No debe usarse `user:core_users(...)` ni `user:users(...)` embebido; consultar `core_tenant_memberships` y resolver nombres/correos desde `public.core_users` con `.in('id', ids)`.
3. **Alta directa de tenants en `0-panel` (`NewTenantModal.jsx` + `0-panel/src/config/routes.js`):**
   - **Estado:** **Ya corregido para `academia`; aplica al dar de alta nuevas apps del Hub.**
   - **Alcance:** Panel Super Administrador del Hub.
   - **Cambio:** se registró `academia` (`Qaway Academy` → `/academy/app/admin`) en `HUB_APP_OPTIONS` y `TENANT_APP_ROUTES`.
4. **Primer ingreso con `trg_acad_profiles_guard` vs `admin-provision-user`:**
   - **Estado:** **Corregido en `3-academy`; aún puede afectar a otras apps con trigger de rol mínimo.**
   - **Alcance:** apps que auto-provisionan perfiles locales al primer login mientras un trigger fuerza rol mínimo en `INSERT`.
   - **Regla verificada:** tras `upsert().select()`, conservar en memoria el rol resuelto desde `core_tenant_memberships` / `core_users.role` para no redirigir al usuario como `student`/`viewer` en su primera sesión.
