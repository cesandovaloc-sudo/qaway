# Plan de Acción — Unificación de Academy a Supabase Central (`qrusdsqgygfolxfrafyd`)

Fecha: 2026-12-06  
Estándar aplicado: `docs/13-Estandar_creacion_apps_hub/`

## Etapa 1 — Esquema `acad_*` en Supabase Central (Propuesta SQL sin ejecutar)
1. Revisar y aprobar el borrador `01_propuesta_esquema_acad_en_central.sql` en esta carpeta.
2. Crear las tablas con prefijo `acad_*` en `public` (evitando colisión con `public.payments` y usando `public.users` como identidad única):
   - `acad_categories`, `acad_courses`, `acad_modules`, `acad_lessons`, `acad_resources`
   - `acad_tasks`, `acad_submissions`
   - `acad_enrollments`, `acad_progress`, `acad_certificates`, `acad_payments`
   - `acad_quizzes`, `acad_quiz_questions`, `acad_quiz_attempts`
   - `acad_role_permissions`, `acad_notifications`, `acad_activity_logs`
3. Incluir `tenant_id uuid REFERENCES public.tenants(id)` (nullable para cursos globales de Qaway Lab, requerido para ediciones/programas corporativos futuros) y políticas RLS `TO authenticated` apoyadas en `is_platform_admin()` y `auth.uid()`.
4. Crear buckets privados `acad-resources` y `acad-certificates` (o reutilizar `resources` / `certificates` si no existen en Central) con RLS de lectura por matrícula/rol.
5. Registrar RPCs y triggers: `acad_update_lesson_progress`, `acad_grade_quiz_attempt`, `acad_enroll_after_payment`.

## Etapa 2 — Migración de Datos y Storage (desde `jkstekoaiwdjpivkrsil`)
1. Emparejar los `20` usuarios de `Qaway-Academy` por `email` con `auth.users` / `public.users` de Central (creando los faltantes en Central con enlace a `user_app_roles` para `'academy'`).
2. Migrar en orden referencial: `16` cursos, `28` módulos, `55` lecciones, `1` quiz, `34` matrículas, `15` registros de progreso y `1` certificado.
3. Copiar archivos privados de Storage (`resources`, `certificates`) hacia Supabase Central.

## Etapa 3 — Unificación de Acceso y Servicios en Frontend (`1-qawaylab-web`)
1. Reemplazar el cliente `src/pages/4-academy/2-qawaylab-app-academy-real/src/lib/supabase.ts` y `src/integrations/academy/academy.client.ts` para reutilizar el cliente único central (`src/config/supabase.js` / `getSupabaseClient()` + `getSesionCompartida()`), eliminando `storageKey: 'qaway_academy_auth_token'`.
2. Actualizar `AuthContext.tsx` de Academy para autenticar directo contra `public.users` + `user_app_roles` / `is_platform_admin` (eliminando el bypass falso `superadmin-qaway`), permitiendo acceso inmediato con `s.admin@qawaylab.com` y cualquier usuario del Hub.
3. Actualizar los 17 archivos en `src/pages/4-academy/2-qawaylab-app-academy-real/src/lib/services/` para apuntar a `acad_*` y corregir `autoFetchTranscript` para usar `VITE_SUPABASE_URL`.
4. Corregir los bugs detectados durante la auditoría (ej. `readOnly` en `3-bootcamp/ficha-negocio/FichaNegocioPage.jsx`).

## Etapa 4 — Cierre y Retiro de Proyecto 2
1. Desplegar Edge Functions `fetch-transcript` y `send-course-offer` en `qrusdsqgygfolxfrafyd`.
2. Validar con `npm run typecheck` + pruebas de login (`s.admin@qawaylab.com` y alumno), reproducción, quiz y descarga de recursos.
3. Retirar `VITE_ACADEMY_SUPABASE_URL` / `VITE_ACADEMY_SUPABASE_ANON_KEY`, archivar/eliminar la carpeta standalone desfasada `2-qawaylab-app-academy-real` y pausar `jkstekoaiwdjpivkrsil`.
4. Registrar migración ejecutada en `supabase/migrations/` y marcar **[EJECUTADO Y VALIDADO]** en `3-Cambios_y_validacion.md`.
