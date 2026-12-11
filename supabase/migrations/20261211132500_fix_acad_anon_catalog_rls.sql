-- Separa las políticas de lectura pública (anon vs authenticated) en Academy
-- para que anon no evalúe acad_is_admin() (revocada a anon en fase de hardening).

BEGIN;

-- 1. acad_categories
DROP POLICY IF EXISTS "acad_categories_public_read" ON public.acad_categories;
DROP POLICY IF EXISTS "acad_categories_anon_read" ON public.acad_categories;
DROP POLICY IF EXISTS "acad_categories_auth_read" ON public.acad_categories;
CREATE POLICY "acad_categories_anon_read" ON public.acad_categories
  FOR SELECT TO anon
  USING (is_active = true);
CREATE POLICY "acad_categories_auth_read" ON public.acad_categories
  FOR SELECT TO authenticated
  USING ((is_active = true) OR public.acad_is_admin());

-- 2. acad_courses
DROP POLICY IF EXISTS "acad_courses_public_read" ON public.acad_courses;
DROP POLICY IF EXISTS "acad_courses_anon_read" ON public.acad_courses;
DROP POLICY IF EXISTS "acad_courses_auth_read" ON public.acad_courses;
CREATE POLICY "acad_courses_anon_read" ON public.acad_courses
  FOR SELECT TO anon
  USING (status = 'published'::text);
CREATE POLICY "acad_courses_auth_read" ON public.acad_courses
  FOR SELECT TO authenticated
  USING ((status = 'published'::text) OR (instructor_id = auth.uid()) OR public.acad_is_admin());

-- 3. acad_modules
DROP POLICY IF EXISTS "acad_modules_read" ON public.acad_modules;
DROP POLICY IF EXISTS "acad_modules_anon_read" ON public.acad_modules;
DROP POLICY IF EXISTS "acad_modules_auth_read" ON public.acad_modules;
CREATE POLICY "acad_modules_anon_read" ON public.acad_modules
  FOR SELECT TO anon
  USING (
    EXISTS (
      SELECT 1 FROM public.acad_courses c
      WHERE c.id = acad_modules.course_id
        AND c.status = 'published'::text
    )
  );
CREATE POLICY "acad_modules_auth_read" ON public.acad_modules
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.acad_courses c
      WHERE c.id = acad_modules.course_id
        AND ((c.status = 'published'::text) OR (c.instructor_id = auth.uid()) OR public.acad_is_admin())
    )
  );

-- 4. acad_lessons
DROP POLICY IF EXISTS "acad_lessons_read" ON public.acad_lessons;
DROP POLICY IF EXISTS "acad_lessons_anon_read" ON public.acad_lessons;
DROP POLICY IF EXISTS "acad_lessons_auth_read" ON public.acad_lessons;
CREATE POLICY "acad_lessons_anon_read" ON public.acad_lessons
  FOR SELECT TO anon
  USING (
    EXISTS (
      SELECT 1
      FROM public.acad_modules m
      JOIN public.acad_courses c ON c.id = m.course_id
      WHERE m.id = acad_lessons.module_id
        AND c.status = 'published'::text
    )
  );
CREATE POLICY "acad_lessons_auth_read" ON public.acad_lessons
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.acad_modules m
      JOIN public.acad_courses c ON c.id = m.course_id
      WHERE m.id = acad_lessons.module_id
        AND ((c.status = 'published'::text) OR (c.instructor_id = auth.uid()) OR public.acad_is_admin())
    )
  );

COMMIT;
