# 1. Diagnóstico y Propuesta SQL — Auditoría Integral Esquema `acad_*`

**Fecha:** 2026-12-16  
**Proyecto:** Supabase Central (`qrusdsqgygfolxfrafyd`)  
**Skill aplicada:** `supabase-postgres-best-practices`  
**Estado:** Borrador previo a ejecución

---

## Resumen de auditoría (20/20 tablas `acad_*`)

- **Prefijo:** 20/20 tablas usan `acad_*` (0 tablas huérfanas).
- **RLS:** 20/20 con RLS habilitado, 0 políticas abiertas con `true`, todas con `(SELECT auth.uid())`.
- **Privilegios `anon`:** 16/20 con 0 privilegios para `anon`; 4 de catálogo público con `SELECT`.
- **Índices FK:** 35/35 FKs cubiertas (0 FKs sin índice).
- **Brechas a corregir:**
  1. `COMMENT ON TABLE` faltante en 20/20 tablas `acad_*`.
  2. Trigger `BEFORE UPDATE` para `updated_at` faltante en 8 tablas (`acad_categories`, `acad_courses`, `acad_lessons`, `acad_modules`, `acad_profiles`, `acad_progress`, `acad_quizzes`, `acad_role_permissions`) + `search_path` mutable en `handle_updated_at()` y `acad_update_lesson_progress()`.
  3. `acad_courses_slug_key` global → reemplazar por índice único por tenant `acad_courses_tenant_slug_uidx`.
  4. Revocar `EXECUTE` indebido a `PUBLIC`/`anon` en funciones `SECURITY DEFINER` (`acad_admin_enroll_student`, `acad_can_read_course`, `acad_effective_role`, `acad_user_in_tenant`, `acad_payments_guard`, `acad_profiles_guard`).
  5. Eliminar 2 índices duplicados (`idx_acad_enrollments_student_course`, `idx_acad_lesson_notes_student`).

---

## SQL Propuesto

```sql
BEGIN;

-- 1. Fijar search_path en handle_updated_at() y acad_update_lesson_progress()
ALTER FUNCTION public.handle_updated_at() SET search_path = public, pg_temp;
ALTER FUNCTION public.acad_update_lesson_progress(uuid, integer, integer, boolean) SET search_path = public, pg_temp;

-- 2. Revocar EXECUTE indebido a anon/PUBLIC en funciones SECURITY DEFINER acad_*
REVOKE ALL ON FUNCTION public.acad_admin_enroll_student(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.acad_admin_enroll_student(uuid, uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.acad_can_read_course(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.acad_can_read_course(uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.acad_effective_role(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.acad_effective_role(uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.acad_user_in_tenant(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.acad_user_in_tenant(uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.acad_payments_guard() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.acad_profiles_guard() FROM PUBLIC, anon, authenticated;

-- 3. Hacer acad_courses.slug único por tenant
ALTER TABLE public.acad_courses DROP CONSTRAINT IF EXISTS acad_courses_slug_key;
CREATE UNIQUE INDEX IF NOT EXISTS acad_courses_tenant_slug_uidx
  ON public.acad_courses USING btree (COALESCE(tenant_id, '00000000-0000-0000-0000-000000000000'::uuid), slug);

-- 4. Eliminar índices duplicados exactos de restricciones UNIQUE
DROP INDEX IF EXISTS public.idx_acad_enrollments_student_course;
DROP INDEX IF EXISTS public.idx_acad_lesson_notes_student;

-- 5. Triggers BEFORE UPDATE para updated_at en las 8 tablas faltantes
DROP TRIGGER IF EXISTS trg_acad_categories_updated ON public.acad_categories;
CREATE TRIGGER trg_acad_categories_updated
  BEFORE UPDATE ON public.acad_categories
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trg_acad_courses_updated ON public.acad_courses;
CREATE TRIGGER trg_acad_courses_updated
  BEFORE UPDATE ON public.acad_courses
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trg_acad_lessons_updated ON public.acad_lessons;
CREATE TRIGGER trg_acad_lessons_updated
  BEFORE UPDATE ON public.acad_lessons
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trg_acad_modules_updated ON public.acad_modules;
CREATE TRIGGER trg_acad_modules_updated
  BEFORE UPDATE ON public.acad_modules
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trg_acad_profiles_updated ON public.acad_profiles;
CREATE TRIGGER trg_acad_profiles_updated
  BEFORE UPDATE ON public.acad_profiles
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trg_acad_progress_updated ON public.acad_progress;
CREATE TRIGGER trg_acad_progress_updated
  BEFORE UPDATE ON public.acad_progress
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trg_acad_quizzes_updated ON public.acad_quizzes;
CREATE TRIGGER trg_acad_quizzes_updated
  BEFORE UPDATE ON public.acad_quizzes
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trg_acad_role_permissions_updated ON public.acad_role_permissions;
CREATE TRIGGER trg_acad_role_permissions_updated
  BEFORE UPDATE ON public.acad_role_permissions
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- 6. COMMENT ON TABLE en las 20 tablas acad_*
COMMENT ON TABLE public.acad_activity_logs IS 'Bitácora de actividad de usuarios en Academy, aislada por tenant_id.';
COMMENT ON TABLE public.acad_categories IS 'Catálogo de categorías de cursos de Academy (globales con tenant_id NULL o propias por tenant).';
COMMENT ON TABLE public.acad_certificates IS 'Certificados emitidos a estudiantes por completar cursos en Academy.';
COMMENT ON TABLE public.acad_courses IS 'Catálogo principal de cursos de Academy (globales con tenant_id NULL o privados por tenant).';
COMMENT ON TABLE public.acad_enrollments IS 'Matrículas de estudiantes en cursos de Academy, aisladas por tenant_id.';
COMMENT ON TABLE public.acad_lesson_notes IS 'Notas personales del estudiante por lección.';
COMMENT ON TABLE public.acad_lessons IS 'Lecciones pertenecientes a cada módulo de un curso de Academy.';
COMMENT ON TABLE public.acad_modules IS 'Módulos temáticos que agrupan las lecciones de un curso de Academy.';
COMMENT ON TABLE public.acad_notifications IS 'Notificaciones in-app específicas del usuario en Academy.';
COMMENT ON TABLE public.acad_payments IS 'Registro de pagos de cursos con validación de monto/estado protegida por trigger.';
COMMENT ON TABLE public.acad_profiles IS 'Perfil extendido de Academy (1:1 con core_users) con rol protegido por trigger.';
COMMENT ON TABLE public.acad_progress IS 'Progreso de visualización y completitud del estudiante por lección.';
COMMENT ON TABLE public.acad_quiz_attempts IS 'Intentos y puntajes obtenidos por estudiantes en cuestionarios de lección.';
COMMENT ON TABLE public.acad_quiz_questions IS 'Preguntas y opciones de respuesta de cada cuestionario en Academy.';
COMMENT ON TABLE public.acad_quizzes IS 'Evaluaciones/cuestionarios asociados a una lección de Academy.';
COMMENT ON TABLE public.acad_resources IS 'Recursos descargables o enlaces adjuntos a cursos, lecciones o catálogo global.';
COMMENT ON TABLE public.acad_role_permissions IS 'Matriz de permisos por rol en Academy, personalizable por tenant_id.';
COMMENT ON TABLE public.acad_saved_paths IS 'Rutas de aprendizaje guardadas por cada estudiante.';
COMMENT ON TABLE public.acad_submissions IS 'Entregas de tareas enviadas por estudiantes y su revisión docente.';
COMMENT ON TABLE public.acad_tasks IS 'Tareas prácticas asignadas dentro de una lección de Academy.';

COMMIT;
