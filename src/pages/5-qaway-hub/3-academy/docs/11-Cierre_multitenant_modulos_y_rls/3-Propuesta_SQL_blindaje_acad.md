# 3. Propuesta SQL de Blindaje Integral `acad_*` ([EJECUTADO Y VALIDADO — 2026-12-16])

**Fecha:** 2026-12-16  
**Proyecto:** Supabase Central (`qrusdsqgygfolxfrafyd`)  
**Estado:** `[EJECUTADO Y VALIDADO]` — Ejecutado en SQL Editor de Supabase con resultado `Success. No rows returned`.

## Alcance
1. Revocar privilegios `ALL` otorgados a `anon` en las 20 tablas `acad_*` y re-otorgar únicamente `SELECT` a `anon` en las 4 tablas de catálogo público (`acad_courses`, `acad_categories`, `acad_modules`, `acad_lessons`).
2. Agregar `tenant_id` a `acad_activity_logs` y `acad_role_permissions` (con índice único `acad_role_permissions_tenant_role_perm_uidx`).
3. Crear los 14 índices FK faltantes + 2 índices de `tenant_id`.
4. Corregir fuga multi-tenant en `acad_is_admin()`, `acad_user_in_tenant()`, `acad_can_access_course_material()` y `acad_can_read_course()`.
5. Separar políticas RLS por operación con `(select auth.uid())` y scope por tenant en las 14 tablas `acad_*` restantes.

```sql
BEGIN;

-- 1. REVOCAR PRIVILEGIOS `anon` EN TODAS LAS TABLAS `acad_*`
--    Y RE-OTORGAR SOLO `SELECT` EN LAS 4 TABLAS DE CATÁLOGO PÚBLICO
REVOKE ALL ON TABLE
  public.acad_activity_logs,
  public.acad_categories,
  public.acad_certificates,
  public.acad_courses,
  public.acad_enrollments,
  public.acad_lesson_notes,
  public.acad_lessons,
  public.acad_modules,
  public.acad_notifications,
  public.acad_payments,
  public.acad_profiles,
  public.acad_progress,
  public.acad_quiz_attempts,
  public.acad_quiz_questions,
  public.acad_quizzes,
  public.acad_resources,
  public.acad_role_permissions,
  public.acad_saved_paths,
  public.acad_submissions,
  public.acad_tasks
FROM anon;

GRANT SELECT ON TABLE
  public.acad_courses,
  public.acad_categories,
  public.acad_modules,
  public.acad_lessons
TO anon;

-- 2. AGREGAR `tenant_id` A `acad_activity_logs` Y `acad_role_permissions`
ALTER TABLE public.acad_activity_logs
  ADD COLUMN IF NOT EXISTS tenant_id uuid REFERENCES public.core_tenants(id) ON DELETE CASCADE;

ALTER TABLE public.acad_role_permissions
  ADD COLUMN IF NOT EXISTS tenant_id uuid REFERENCES public.core_tenants(id) ON DELETE CASCADE;

ALTER TABLE public.acad_role_permissions
  DROP CONSTRAINT IF EXISTS acad_role_permissions_role_permission_key_key;

DROP INDEX IF EXISTS public.acad_role_permissions_role_permission_key_key;

CREATE UNIQUE INDEX IF NOT EXISTS acad_role_permissions_tenant_role_perm_uidx
  ON public.acad_role_permissions (
    COALESCE(tenant_id, '00000000-0000-0000-0000-000000000000'::uuid),
    role,
    permission_key
  );

-- 3. CREAR LOS 14 ÍNDICES FK FALTANTES + ÍNDICES DE `tenant_id` NUEVOS
CREATE INDEX IF NOT EXISTS idx_acad_activity_logs_user ON public.acad_activity_logs (user_id);
CREATE INDEX IF NOT EXISTS idx_acad_activity_logs_tenant ON public.acad_activity_logs (tenant_id);
CREATE INDEX IF NOT EXISTS idx_acad_certificates_course ON public.acad_certificates (course_id);
CREATE INDEX IF NOT EXISTS idx_acad_lesson_notes_lesson ON public.acad_lesson_notes (lesson_id);
CREATE INDEX IF NOT EXISTS idx_acad_payments_approved_by ON public.acad_payments (approved_by);
CREATE INDEX IF NOT EXISTS idx_acad_payments_course ON public.acad_payments (course_id);
CREATE INDEX IF NOT EXISTS idx_acad_payments_student ON public.acad_payments (student_id);
CREATE INDEX IF NOT EXISTS idx_acad_quiz_attempts_quiz ON public.acad_quiz_attempts (quiz_id);
CREATE INDEX IF NOT EXISTS idx_acad_quiz_attempts_student ON public.acad_quiz_attempts (student_id);
CREATE INDEX IF NOT EXISTS idx_acad_quiz_questions_quiz ON public.acad_quiz_questions (quiz_id);
CREATE INDEX IF NOT EXISTS idx_acad_quizzes_lesson ON public.acad_quizzes (lesson_id);
CREATE INDEX IF NOT EXISTS idx_acad_role_permissions_tenant ON public.acad_role_permissions (tenant_id);
CREATE INDEX IF NOT EXISTS idx_acad_submissions_reviewed_by ON public.acad_submissions (reviewed_by);
CREATE INDEX IF NOT EXISTS idx_acad_submissions_student ON public.acad_submissions (student_id);
CREATE INDEX IF NOT EXISTS idx_acad_submissions_task ON public.acad_submissions (task_id);
CREATE INDEX IF NOT EXISTS idx_acad_tasks_lesson ON public.acad_tasks (lesson_id);

-- 4. CORREGIR FUNCIONES HELPER MULTI-TENANT Y `(select auth.uid())`
CREATE OR REPLACE FUNCTION public.acad_is_admin()
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public', 'pg_temp'
AS $function$
  SELECT COALESCE(public.is_platform_admin(), false);
$function$;

CREATE OR REPLACE FUNCTION public.acad_user_in_tenant(p_tenant_id uuid)
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public', 'pg_temp'
AS $function$
  SELECT p_tenant_id IS NOT NULL
    AND EXISTS (
      SELECT 1 FROM public.core_tenant_memberships tm
      WHERE tm.user_id = (select auth.uid())
        AND tm.tenant_id = p_tenant_id
        AND tm.status = 'active'
    );
$function$;

CREATE OR REPLACE FUNCTION public.acad_can_access_course_material(p_course_id uuid)
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public', 'pg_temp'
AS $function$
  SELECT EXISTS (
    SELECT 1 FROM public.acad_courses c
    WHERE c.id = p_course_id
      AND (
        (c.status = 'published' AND COALESCE(c.is_free, false) AND (c.tenant_id IS NULL OR public.acad_user_in_tenant(c.tenant_id)))
        OR c.instructor_id = (select auth.uid())
        OR public.acad_is_tenant_manager(c.tenant_id)
        OR EXISTS (SELECT 1 FROM public.acad_enrollments e WHERE e.course_id = c.id AND e.student_id = (select auth.uid()) AND e.status IN ('active', 'completed'))
        OR public.check_user_course_access((select auth.uid()), c.id)
      )
  );
$function$;

CREATE OR REPLACE FUNCTION public.acad_can_read_course(p_course_id uuid)
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public', 'pg_temp'
AS $function$
  SELECT EXISTS (
    SELECT 1 FROM public.acad_courses c
    WHERE c.id = p_course_id
      AND (
        (c.status = 'published' AND c.tenant_id IS NULL)
        OR public.acad_user_in_tenant(c.tenant_id)
        OR c.instructor_id = (select auth.uid())
        OR public.acad_is_tenant_manager(c.tenant_id)
        OR public.acad_is_admin()
      )
  );
$function$;

-- 5. POLÍTICAS RLS SEPARADAS CON `(select auth.uid())` Y SCOPE POR TENANT
DROP POLICY IF EXISTS acad_activity_logs_insert ON public.acad_activity_logs;
DROP POLICY IF EXISTS acad_activity_logs_own ON public.acad_activity_logs;
DROP POLICY IF EXISTS acad_activity_logs_select ON public.acad_activity_logs;
DROP POLICY IF EXISTS acad_activity_logs_delete ON public.acad_activity_logs;

CREATE POLICY acad_activity_logs_select ON public.acad_activity_logs FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()) OR public.acad_is_tenant_manager(tenant_id) OR public.acad_is_admin());
CREATE POLICY acad_activity_logs_insert ON public.acad_activity_logs FOR INSERT TO authenticated
  WITH CHECK ((user_id = (select auth.uid()) AND (tenant_id IS NULL OR public.acad_user_in_tenant(tenant_id))) OR public.acad_is_tenant_manager(tenant_id) OR public.acad_is_admin());
CREATE POLICY acad_activity_logs_delete ON public.acad_activity_logs FOR DELETE TO authenticated
  USING (public.acad_is_tenant_manager(tenant_id) OR public.acad_is_admin());

DROP POLICY IF EXISTS acad_categories_admin_all ON public.acad_categories;
DROP POLICY IF EXISTS acad_categories_staff_insert ON public.acad_categories;
DROP POLICY IF EXISTS acad_categories_insert ON public.acad_categories;
DROP POLICY IF EXISTS acad_categories_update ON public.acad_categories;
DROP POLICY IF EXISTS acad_categories_delete ON public.acad_categories;

CREATE POLICY acad_categories_insert ON public.acad_categories FOR INSERT TO authenticated
  WITH CHECK (public.acad_is_tenant_manager(tenant_id) OR public.acad_is_admin());
CREATE POLICY acad_categories_update ON public.acad_categories FOR UPDATE TO authenticated
  USING (public.acad_is_tenant_manager(tenant_id) OR public.acad_is_admin())
  WITH CHECK (public.acad_is_tenant_manager(tenant_id) OR public.acad_is_admin());
CREATE POLICY acad_categories_delete ON public.acad_categories FOR DELETE TO authenticated
  USING (public.acad_is_tenant_manager(tenant_id) OR public.acad_is_admin());

DROP POLICY IF EXISTS acad_certificates_admin ON public.acad_certificates;
DROP POLICY IF EXISTS acad_certificates_select ON public.acad_certificates;
DROP POLICY IF EXISTS acad_certificates_insert ON public.acad_certificates;
DROP POLICY IF EXISTS acad_certificates_update ON public.acad_certificates;
DROP POLICY IF EXISTS acad_certificates_delete ON public.acad_certificates;

CREATE POLICY acad_certificates_select ON public.acad_certificates FOR SELECT TO authenticated
  USING ((student_id = (select auth.uid()) AND (tenant_id IS NULL OR public.acad_user_in_tenant(tenant_id))) OR public.acad_is_tenant_manager(tenant_id) OR public.acad_is_admin());
CREATE POLICY acad_certificates_insert ON public.acad_certificates FOR INSERT TO authenticated
  WITH CHECK (public.acad_is_tenant_manager(tenant_id) OR public.acad_is_admin());
CREATE POLICY acad_certificates_update ON public.acad_certificates FOR UPDATE TO authenticated
  USING (public.acad_is_tenant_manager(tenant_id) OR public.acad_is_admin())
  WITH CHECK (public.acad_is_tenant_manager(tenant_id) OR public.acad_is_admin());
CREATE POLICY acad_certificates_delete ON public.acad_certificates FOR DELETE TO authenticated
  USING (public.acad_is_tenant_manager(tenant_id) OR public.acad_is_admin());

DROP POLICY IF EXISTS acad_courses_auth_read ON public.acad_courses;
DROP POLICY IF EXISTS acad_courses_write ON public.acad_courses;
DROP POLICY IF EXISTS acad_courses_insert ON public.acad_courses;
DROP POLICY IF EXISTS acad_courses_update ON public.acad_courses;
DROP POLICY IF EXISTS acad_courses_delete ON public.acad_courses;

CREATE POLICY acad_courses_auth_read ON public.acad_courses FOR SELECT TO authenticated
  USING ((status = 'published'::text AND tenant_id IS NULL) OR public.acad_user_in_tenant(tenant_id) OR instructor_id = (select auth.uid()) OR public.acad_is_tenant_manager(tenant_id) OR public.acad_is_admin());
CREATE POLICY acad_courses_insert ON public.acad_courses FOR INSERT TO authenticated
  WITH CHECK (public.acad_is_tenant_manager(tenant_id) OR public.acad_is_admin());
CREATE POLICY acad_courses_update ON public.acad_courses FOR UPDATE TO authenticated
  USING (public.acad_is_tenant_manager(tenant_id) OR public.acad_is_admin() OR (instructor_id = (select auth.uid()) AND (tenant_id IS NULL OR public.acad_user_in_tenant(tenant_id))))
  WITH CHECK (public.acad_is_tenant_manager(tenant_id) OR public.acad_is_admin() OR (instructor_id = (select auth.uid()) AND (tenant_id IS NULL OR public.acad_user_in_tenant(tenant_id))));
CREATE POLICY acad_courses_delete ON public.acad_courses FOR DELETE TO authenticated
  USING (public.acad_is_tenant_manager(tenant_id) OR public.acad_is_admin());

DROP POLICY IF EXISTS acad_enrollments_admin ON public.acad_enrollments;
DROP POLICY IF EXISTS acad_enrollments_select ON public.acad_enrollments;
DROP POLICY IF EXISTS acad_enrollments_insert ON public.acad_enrollments;
DROP POLICY IF EXISTS acad_enrollments_update ON public.acad_enrollments;
DROP POLICY IF EXISTS acad_enrollments_delete ON public.acad_enrollments;

CREATE POLICY acad_enrollments_select ON public.acad_enrollments FOR SELECT TO authenticated
  USING ((student_id = (select auth.uid()) AND (tenant_id IS NULL OR public.acad_user_in_tenant(tenant_id))) OR public.acad_is_tenant_manager(tenant_id) OR public.acad_is_admin());
CREATE POLICY acad_enrollments_insert ON public.acad_enrollments FOR INSERT TO authenticated
  WITH CHECK (public.acad_is_tenant_manager(tenant_id) OR public.acad_is_admin());
CREATE POLICY acad_enrollments_update ON public.acad_enrollments FOR UPDATE TO authenticated
  USING (public.acad_is_tenant_manager(tenant_id) OR public.acad_is_admin())
  WITH CHECK (public.acad_is_tenant_manager(tenant_id) OR public.acad_is_admin());
CREATE POLICY acad_enrollments_delete ON public.acad_enrollments FOR DELETE TO authenticated
  USING (public.acad_is_tenant_manager(tenant_id) OR public.acad_is_admin());

DROP POLICY IF EXISTS acad_lesson_notes_own ON public.acad_lesson_notes;
DROP POLICY IF EXISTS acad_lesson_notes_select ON public.acad_lesson_notes;
DROP POLICY IF EXISTS acad_lesson_notes_insert ON public.acad_lesson_notes;
DROP POLICY IF EXISTS acad_lesson_notes_update ON public.acad_lesson_notes;
DROP POLICY IF EXISTS acad_lesson_notes_delete ON public.acad_lesson_notes;

CREATE POLICY acad_lesson_notes_select ON public.acad_lesson_notes FOR SELECT TO authenticated USING (student_id = (select auth.uid()));
CREATE POLICY acad_lesson_notes_insert ON public.acad_lesson_notes FOR INSERT TO authenticated WITH CHECK (student_id = (select auth.uid()));
CREATE POLICY acad_lesson_notes_update ON public.acad_lesson_notes FOR UPDATE TO authenticated USING (student_id = (select auth.uid())) WITH CHECK (student_id = (select auth.uid()));
CREATE POLICY acad_lesson_notes_delete ON public.acad_lesson_notes FOR DELETE TO authenticated USING (student_id = (select auth.uid()));

DROP POLICY IF EXISTS acad_notifications_own ON public.acad_notifications;
DROP POLICY IF EXISTS acad_notifications_select ON public.acad_notifications;
DROP POLICY IF EXISTS acad_notifications_insert ON public.acad_notifications;
DROP POLICY IF EXISTS acad_notifications_update ON public.acad_notifications;
DROP POLICY IF EXISTS acad_notifications_delete ON public.acad_notifications;

CREATE POLICY acad_notifications_select ON public.acad_notifications FOR SELECT TO authenticated USING (user_id = (select auth.uid()) OR public.acad_is_admin());
CREATE POLICY acad_notifications_insert ON public.acad_notifications FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()) OR public.acad_is_admin());
CREATE POLICY acad_notifications_update ON public.acad_notifications FOR UPDATE TO authenticated USING (user_id = (select auth.uid()) OR public.acad_is_admin()) WITH CHECK (user_id = (select auth.uid()) OR public.acad_is_admin());
CREATE POLICY acad_notifications_delete ON public.acad_notifications FOR DELETE TO authenticated USING (user_id = (select auth.uid()) OR public.acad_is_admin());

DROP POLICY IF EXISTS acad_payments_admin ON public.acad_payments;
DROP POLICY IF EXISTS acad_payments_insert_own_pending ON public.acad_payments;
DROP POLICY IF EXISTS acad_payments_select ON public.acad_payments;
DROP POLICY IF EXISTS acad_payments_insert_admin ON public.acad_payments;
DROP POLICY IF EXISTS acad_payments_update ON public.acad_payments;
DROP POLICY IF EXISTS acad_payments_delete ON public.acad_payments;

CREATE POLICY acad_payments_select ON public.acad_payments FOR SELECT TO authenticated
  USING ((student_id = (select auth.uid()) AND (tenant_id IS NULL OR public.acad_user_in_tenant(tenant_id))) OR public.acad_is_tenant_manager(tenant_id) OR public.acad_is_admin());
CREATE POLICY acad_payments_insert_own_pending ON public.acad_payments FOR INSERT TO authenticated
  WITH CHECK (student_id = (select auth.uid()) AND status = 'pending'::text);
CREATE POLICY acad_payments_insert_admin ON public.acad_payments FOR INSERT TO authenticated
  WITH CHECK (public.acad_is_tenant_manager(tenant_id) OR public.acad_is_admin());
CREATE POLICY acad_payments_update ON public.acad_payments FOR UPDATE TO authenticated
  USING (public.acad_is_tenant_manager(tenant_id) OR public.acad_is_admin())
  WITH CHECK (public.acad_is_tenant_manager(tenant_id) OR public.acad_is_admin());
CREATE POLICY acad_payments_delete ON public.acad_payments FOR DELETE TO authenticated
  USING (public.acad_is_tenant_manager(tenant_id) OR public.acad_is_admin());

DROP POLICY IF EXISTS acad_profiles_update ON public.acad_profiles;
DROP POLICY IF EXISTS acad_profiles_upsert_own ON public.acad_profiles;
DROP POLICY IF EXISTS acad_profiles_insert ON public.acad_profiles;

CREATE POLICY acad_profiles_insert ON public.acad_profiles FOR INSERT TO authenticated WITH CHECK (id = (select auth.uid()) OR public.acad_is_admin());
CREATE POLICY acad_profiles_update ON public.acad_profiles FOR UPDATE TO authenticated USING (id = (select auth.uid()) OR public.acad_is_admin()) WITH CHECK (id = (select auth.uid()) OR public.acad_is_admin());

DROP POLICY IF EXISTS acad_progress_admin_all ON public.acad_progress;
DROP POLICY IF EXISTS acad_progress_insert ON public.acad_progress;
DROP POLICY IF EXISTS acad_progress_update ON public.acad_progress;
DROP POLICY IF EXISTS acad_progress_delete ON public.acad_progress;

CREATE POLICY acad_progress_insert ON public.acad_progress FOR INSERT TO authenticated
  WITH CHECK (public.acad_is_admin() OR EXISTS (SELECT 1 FROM public.acad_lessons l JOIN public.acad_modules m ON m.id = l.module_id WHERE l.id = acad_progress.lesson_id AND public.acad_can_manage_course(m.course_id)));
CREATE POLICY acad_progress_update ON public.acad_progress FOR UPDATE TO authenticated
  USING (public.acad_is_admin() OR EXISTS (SELECT 1 FROM public.acad_lessons l JOIN public.acad_modules m ON m.id = l.module_id WHERE l.id = acad_progress.lesson_id AND public.acad_can_manage_course(m.course_id)))
  WITH CHECK (public.acad_is_admin() OR EXISTS (SELECT 1 FROM public.acad_lessons l JOIN public.acad_modules m ON m.id = l.module_id WHERE l.id = acad_progress.lesson_id AND public.acad_can_manage_course(m.course_id)));
CREATE POLICY acad_progress_delete ON public.acad_progress FOR DELETE TO authenticated
  USING (public.acad_is_admin() OR EXISTS (SELECT 1 FROM public.acad_lessons l JOIN public.acad_modules m ON m.id = l.module_id WHERE l.id = acad_progress.lesson_id AND public.acad_can_manage_course(m.course_id)));

DROP POLICY IF EXISTS acad_quiz_attempts_own ON public.acad_quiz_attempts;
DROP POLICY IF EXISTS acad_quiz_attempts_select ON public.acad_quiz_attempts;
DROP POLICY IF EXISTS acad_quiz_attempts_insert ON public.acad_quiz_attempts;
DROP POLICY IF EXISTS acad_quiz_attempts_update ON public.acad_quiz_attempts;
DROP POLICY IF EXISTS acad_quiz_attempts_delete ON public.acad_quiz_attempts;

CREATE POLICY acad_quiz_attempts_select ON public.acad_quiz_attempts FOR SELECT TO authenticated
  USING (student_id = (select auth.uid()) OR EXISTS (SELECT 1 FROM public.acad_quizzes q JOIN public.acad_lessons l ON l.id = q.lesson_id JOIN public.acad_modules m ON m.id = l.module_id WHERE q.id = acad_quiz_attempts.quiz_id AND public.acad_can_manage_course(m.course_id)));
CREATE POLICY acad_quiz_attempts_insert ON public.acad_quiz_attempts FOR INSERT TO authenticated
  WITH CHECK (student_id = (select auth.uid()));
CREATE POLICY acad_quiz_attempts_update ON public.acad_quiz_attempts FOR UPDATE TO authenticated
  USING (student_id = (select auth.uid()) OR EXISTS (SELECT 1 FROM public.acad_quizzes q JOIN public.acad_lessons l ON l.id = q.lesson_id JOIN public.acad_modules m ON m.id = l.module_id WHERE q.id = acad_quiz_attempts.quiz_id AND public.acad_can_manage_course(m.course_id)))
  WITH CHECK (student_id = (select auth.uid()) OR EXISTS (SELECT 1 FROM public.acad_quizzes q JOIN public.acad_lessons l ON l.id = q.lesson_id JOIN public.acad_modules m ON m.id = l.module_id WHERE q.id = acad_quiz_attempts.quiz_id AND public.acad_can_manage_course(m.course_id)));
CREATE POLICY acad_quiz_attempts_delete ON public.acad_quiz_attempts FOR DELETE TO authenticated
  USING (student_id = (select auth.uid()) OR EXISTS (SELECT 1 FROM public.acad_quizzes q JOIN public.acad_lessons l ON l.id = q.lesson_id JOIN public.acad_modules m ON m.id = l.module_id WHERE q.id = acad_quiz_attempts.quiz_id AND public.acad_can_manage_course(m.course_id)));

DROP POLICY IF EXISTS acad_role_permissions_admin ON public.acad_role_permissions;
DROP POLICY IF EXISTS acad_role_permissions_select ON public.acad_role_permissions;
DROP POLICY IF EXISTS acad_role_permissions_insert ON public.acad_role_permissions;
DROP POLICY IF EXISTS acad_role_permissions_update ON public.acad_role_permissions;
DROP POLICY IF EXISTS acad_role_permissions_delete ON public.acad_role_permissions;

CREATE POLICY acad_role_permissions_select ON public.acad_role_permissions FOR SELECT TO authenticated
  USING ((enabled = true AND (tenant_id IS NULL OR public.acad_user_in_tenant(tenant_id))) OR public.acad_is_tenant_manager(tenant_id) OR public.acad_is_admin());
CREATE POLICY acad_role_permissions_insert ON public.acad_role_permissions FOR INSERT TO authenticated
  WITH CHECK (public.acad_is_tenant_manager(tenant_id) OR public.acad_is_admin());
CREATE POLICY acad_role_permissions_update ON public.acad_role_permissions FOR UPDATE TO authenticated
  USING (public.acad_is_tenant_manager(tenant_id) OR public.acad_is_admin())
  WITH CHECK (public.acad_is_tenant_manager(tenant_id) OR public.acad_is_admin());
CREATE POLICY acad_role_permissions_delete ON public.acad_role_permissions FOR DELETE TO authenticated
  USING (public.acad_is_tenant_manager(tenant_id) OR public.acad_is_admin());

DROP POLICY IF EXISTS acad_saved_paths_own ON public.acad_saved_paths;
DROP POLICY IF EXISTS acad_saved_paths_select ON public.acad_saved_paths;
DROP POLICY IF EXISTS acad_saved_paths_insert ON public.acad_saved_paths;
DROP POLICY IF EXISTS acad_saved_paths_update ON public.acad_saved_paths;
DROP POLICY IF EXISTS acad_saved_paths_delete ON public.acad_saved_paths;

CREATE POLICY acad_saved_paths_select ON public.acad_saved_paths FOR SELECT TO authenticated USING (student_id = (select auth.uid()));
CREATE POLICY acad_saved_paths_insert ON public.acad_saved_paths FOR INSERT TO authenticated WITH CHECK (student_id = (select auth.uid()));
CREATE POLICY acad_saved_paths_update ON public.acad_saved_paths FOR UPDATE TO authenticated USING (student_id = (select auth.uid())) WITH CHECK (student_id = (select auth.uid()));
CREATE POLICY acad_saved_paths_delete ON public.acad_saved_paths FOR DELETE TO authenticated USING (student_id = (select auth.uid()));

DROP POLICY IF EXISTS acad_submissions_insert ON public.acad_submissions;
CREATE POLICY acad_submissions_insert ON public.acad_submissions FOR INSERT TO authenticated
  WITH CHECK (student_id = (select auth.uid()));

COMMIT;
```
