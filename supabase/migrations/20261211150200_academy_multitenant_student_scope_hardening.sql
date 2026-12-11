-- [EJECUTADO Y VALIDADO en qrusdsqgygfolxfrafyd el 2026-12-11]
BEGIN;
DROP POLICY IF EXISTS acad_enrollments_select ON public.acad_enrollments;
CREATE POLICY acad_enrollments_select ON public.acad_enrollments FOR SELECT TO authenticated USING ((student_id=auth.uid()) AND (tenant_id IS NULL OR public.acad_user_in_tenant(tenant_id)) OR public.acad_is_tenant_manager(tenant_id) OR public.acad_is_admin());
DROP POLICY IF EXISTS acad_payments_select ON public.acad_payments;
CREATE POLICY acad_payments_select ON public.acad_payments FOR SELECT TO authenticated USING ((student_id=auth.uid()) AND (tenant_id IS NULL OR public.acad_user_in_tenant(tenant_id)) OR public.acad_is_tenant_manager(tenant_id) OR public.acad_is_admin());
DROP POLICY IF EXISTS acad_certificates_select ON public.acad_certificates;
CREATE POLICY acad_certificates_select ON public.acad_certificates FOR SELECT TO authenticated USING ((student_id=auth.uid()) AND (tenant_id IS NULL OR public.acad_user_in_tenant(tenant_id)) OR public.acad_is_tenant_manager(tenant_id) OR public.acad_is_admin());
COMMIT;
