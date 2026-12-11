-- BORRADOR — depende de 20261211_academy_multitenant_schema_helpers.sql.
-- No ejecutar hasta aprobación explícita y revisión final.

BEGIN;

DROP POLICY IF EXISTS acad_categories_anon_read ON public.acad_categories;
DROP POLICY IF EXISTS acad_categories_auth_read ON public.acad_categories;
CREATE POLICY acad_categories_anon_read ON public.acad_categories
  FOR SELECT TO anon USING (is_active = true AND tenant_id IS NULL);
CREATE POLICY acad_categories_auth_read ON public.acad_categories
  FOR SELECT TO authenticated USING (
    (is_active = true AND tenant_id IS NULL)
    OR public.acad_user_in_tenant(tenant_id)
    OR public.acad_is_tenant_manager(tenant_id)
    OR public.acad_is_admin()
  );

DROP POLICY IF EXISTS acad_courses_anon_read ON public.acad_courses;
DROP POLICY IF EXISTS acad_courses_auth_read ON public.acad_courses;
CREATE POLICY acad_courses_anon_read ON public.acad_courses
  FOR SELECT TO anon USING (status = 'published' AND tenant_id IS NULL);
CREATE POLICY acad_courses_auth_read ON public.acad_courses
  FOR SELECT TO authenticated USING (
    (status = 'published' AND tenant_id IS NULL)
    OR public.acad_user_in_tenant(tenant_id)
    OR instructor_id = auth.uid()
    OR public.acad_is_tenant_manager(tenant_id)
    OR public.acad_is_admin()
  );

DROP POLICY IF EXISTS acad_modules_anon_read ON public.acad_modules;
DROP POLICY IF EXISTS acad_modules_auth_read ON public.acad_modules;
CREATE POLICY acad_modules_anon_read ON public.acad_modules
  FOR SELECT TO anon USING (EXISTS (
    SELECT 1 FROM public.acad_courses c
    WHERE c.id = course_id AND c.status = 'published' AND c.tenant_id IS NULL
  ));
CREATE POLICY acad_modules_auth_read ON public.acad_modules
  FOR SELECT TO authenticated USING (public.acad_can_read_course(course_id));

DROP POLICY IF EXISTS acad_lessons_anon_read ON public.acad_lessons;
DROP POLICY IF EXISTS acad_lessons_auth_read ON public.acad_lessons;
CREATE POLICY acad_lessons_anon_read ON public.acad_lessons
  FOR SELECT TO anon USING (EXISTS (
    SELECT 1 FROM public.acad_modules m JOIN public.acad_courses c ON c.id = m.course_id
    WHERE m.id = module_id AND c.status = 'published' AND c.tenant_id IS NULL
  ));
CREATE POLICY acad_lessons_auth_read ON public.acad_lessons
  FOR SELECT TO authenticated USING (EXISTS (
    SELECT 1 FROM public.acad_modules m
    WHERE m.id = module_id AND public.acad_can_read_course(m.course_id)
  ));

DROP POLICY IF EXISTS acad_enrollments_admin ON public.acad_enrollments;
DROP POLICY IF EXISTS acad_enrollments_select ON public.acad_enrollments;
CREATE POLICY acad_enrollments_admin ON public.acad_enrollments
  FOR ALL TO authenticated USING (
    public.acad_is_tenant_manager(tenant_id) OR public.acad_is_admin()
  ) WITH CHECK (
    public.acad_is_tenant_manager(tenant_id) OR public.acad_is_admin()
  );
CREATE POLICY acad_enrollments_select ON public.acad_enrollments
  FOR SELECT TO authenticated USING (
    student_id = auth.uid()
    OR public.acad_is_tenant_manager(tenant_id)
    OR public.acad_is_admin()
  );

DROP POLICY IF EXISTS acad_payments_admin ON public.acad_payments;
DROP POLICY IF EXISTS acad_payments_select ON public.acad_payments;
CREATE POLICY acad_payments_admin ON public.acad_payments
  FOR ALL TO authenticated USING (
    public.acad_is_tenant_manager(tenant_id) OR public.acad_is_admin()
  ) WITH CHECK (
    public.acad_is_tenant_manager(tenant_id) OR public.acad_is_admin()
  );
CREATE POLICY acad_payments_select ON public.acad_payments
  FOR SELECT TO authenticated USING (
    student_id = auth.uid()
    OR public.acad_is_tenant_manager(tenant_id)
    OR public.acad_is_admin()
  );

DROP POLICY IF EXISTS acad_certificates_admin ON public.acad_certificates;
DROP POLICY IF EXISTS acad_certificates_select ON public.acad_certificates;
CREATE POLICY acad_certificates_admin ON public.acad_certificates
  FOR ALL TO authenticated USING (
    public.acad_is_tenant_manager(tenant_id) OR public.acad_is_admin()
  ) WITH CHECK (
    public.acad_is_tenant_manager(tenant_id) OR public.acad_is_admin()
  );
CREATE POLICY acad_certificates_select ON public.acad_certificates
  FOR SELECT TO authenticated USING (
    student_id = auth.uid()
    OR public.acad_is_tenant_manager(tenant_id)
    OR public.acad_is_admin()
  );

COMMIT;

-- [EJECUTADO Y VALIDADO en qrusdsqgygfolxfrafyd el 2026-12-11]
