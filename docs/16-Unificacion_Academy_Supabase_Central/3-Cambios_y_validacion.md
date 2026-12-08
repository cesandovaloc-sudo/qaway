# Cambios y Validación — Unificación de Academy a Supabase Central

Fecha: 2026-12-06  
Commit previo: `81b6634f` (`docs(academy): registra auditoria y plan de unificacion a supabase central`)  
Estado: **[EJECUTADO Y VALIDADO]**

## 1. Base de datos (`qrusdsqgygfolxfrafyd` — Supabase Central)
- **[EJECUTADO Y VALIDADO]** Creación de 18 tablas `acad_*` (`acad_profiles`, `acad_categories`, `acad_courses`, `acad_modules`, `acad_lessons`, `acad_resources`, `acad_tasks`, `acad_submissions`, `acad_enrollments`, `acad_progress`, `acad_certificates`, `acad_payments`, `acad_quizzes`, `acad_quiz_questions`, `acad_quiz_attempts`, `acad_role_permissions`, `acad_notifications`, `acad_activity_logs`) + vista `public.public_course_catalog` + bucket `certificates`. **Actualización 2026-12-08:** el cierre de deuda agregó `acad_lesson_notes` y `acad_saved_paths`, por lo que hoy son **20 tablas**.
- **[EJECUTADO Y VALIDADO]** Funciones y RPCs: `acad_is_admin()`, `acad_is_teacher_or_admin()`, `acad_update_lesson_progress()`, `acad_enroll_after_payment()`. **Corrección 2026-12-08:** `acad_grade_quiz_attempt` estaba listada en el plan pero **no se creó**; sigue pendiente (la rama quiz está dormida).
- **[EJECUTADO Y VALIDADO]** RLS habilitado en todas las tablas `acad_*` con políticas `TO authenticated` (y lectura pública solo de catálogo publicado).
- **[EJECUTADO Y VALIDADO]** Migración de datos desde `jkstekoaiwdjpivkrsil`:
  - `acad_categories`: `6` filas
  - `acad_courses`: `16` filas (instructor asignado a `s.admin@qawaylab.com` `e478979a-2c16-49a7-892c-4208b95b4031`)
  - `acad_modules`: `28` filas
  - `acad_lessons`: `55` filas
  - `acad_quizzes`: `1` fila (+ `1` pregunta)
  - `acad_resources`: `10` filas
  - `acad_tasks`: `4` filas
  - `acad_profiles`: perfil `admin` creado para `s.admin@qawaylab.com`.
- Registrado en `supabase/migrations/20261206111000_unify_academy_acad_schema.sql`.
- **[EJECUTADO Y VALIDADO]** Endurecimiento de seguridad (`2026-12-06`): `ALTER VIEW public.public_course_catalog SET (security_invoker = true)` y `REVOKE ALL ... FROM PUBLIC, anon` + `GRANT EXECUTE ... TO authenticated` en `acad_enroll_after_payment`, `acad_is_admin`, `acad_is_teacher_or_admin` y `acad_update_lesson_progress`, registrado en `supabase/migrations/20261206140500_harden_academy_view_and_functions.sql` (verificado con `get_advisors`: `0` `security_definer_view` y `0` `anon_security_definer_function_executable` en objetos de Academy).

## 2. Frontend (`1-qawaylab-web`)
- `src/pages/4-academy/2-qawaylab-app-academy-real/src/lib/supabase.ts`: unificado para reutilizar `getSupabaseClient()` de Central (eliminado el segundo `createClient` hacia `jkstekoaiwdjpivkrsil`).
- `src/integrations/academy/academy.client.ts`: unificado sobre `getSupabaseClient()` de Central.
- `src/pages/4-academy/2-qawaylab-app-academy-real/src/contexts/AuthContext.tsx`: autentica directamente contra Central (`public.users` + `acad_profiles` con auto-aprovisionamiento para usuarios del Hub y rol `admin` automático si `is_platform_admin = true`).
- `28` archivos de servicios y páginas en `4-academy/2-qawaylab-app-academy-real/src/` actualizados a `acad_*`, `acad_update_lesson_progress` y `acad_enroll_after_payment`.

## 3. Optimización, Unificación de Login y Limpieza (2026-12-06)
- `AuthContext.tsx`: unificado con `getSesionCompartida()` y `consultaCacheada()` de `src/router/sessionCache.js` (eliminando doble `fetchProfile()` en `INITIAL_SESSION` y contención de lock).
- `lessons.ts` y `Panel.tsx`: agregado `getCoursesProgressBatch()` (2 consultas en paralelo en lugar de N+1 de 30 consultas).
- `UserMenu.tsx`: habilitados `Certificados` y `Recursos` también para `admin`.
- `navigation.js`, `Navbar.jsx`, `AcademyAppPage.jsx`, `routes.ts`, `StudentLayout.tsx`, `AdminLayout.tsx`, `TeacherLayout.tsx`, `LessonLayout.tsx`, `Checkout.tsx`: unificado el acceso con el login central del Hub (`/login?redirect=...`, abriendo en nueva pestaña desde el navbar).
- Limpieza: eliminado alias duplicado `/academy-legacy` (`AppRouter.jsx`, `routesRegistry.js`), variables obsoletas `VITE_ACADEMY_SUPABASE_*` (`.env`, `.env.example`) y carpeta standalone externa `2-qawaylab-app-academy-real`.
- Estándar actualizado en `docs/13-Estandar_creacion_apps_hub/2-Plan_de_accion.md` (`security_invoker = true` en vistas y `REVOKE ... FROM PUBLIC, anon` en funciones `SECURITY DEFINER`).

## 4. Validación ejecutada
- `npm run typecheck`: **exit code 0** (`tsc --noEmit -p tsconfig.json && tsc --noEmit -p tsconfig.crm.json`).
- `supabase_mcp` (`get_advisors` security): **`0`** `security_definer_view` y **`0`** `anon_security_definer_function_executable` en objetos de Academy.

## 5. Adenda 2026-12-08 — Seguridad de tablas (obligatoria)

La validación anterior cubrió `anon` y la existencia de RLS, pero no el diseño de las políticas. La auditoría del 2026-12-08 encontró y corrigió: auto-ascenso de rol en `acad_profiles`, bypass de inscripción por `p_provider_id`, lectura de material sin matrícula, escritura directa de progreso/pagos, falta de idempotencia y de `updated_at`.

- Detalle completo y pruebas negativas: `4-Adenda-2026-12-08-auditoria-cumplimiento-seguridad.md`.
- Migración: `supabase/migrations/20261208120000_acad_security_hardening_phase3.sql`.
- Regla global nueva: `docs/13-Estandar_creacion_apps_hub/4-Adenda-2026-12-08-seguridad-de-tablas.md`.

**Ningún agente debe declarar Academy cerrada sin leer esa adenda.**
