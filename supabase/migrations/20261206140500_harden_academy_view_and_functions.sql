-- Hardening de seguridad para Academy en Supabase Central (2026-12-06)
-- 1. Vista public_course_catalog en modo security_invoker = true
-- 2. Revocar EXECUTE a PUBLIC/anon en funciones SECURITY DEFINER acad_*

ALTER VIEW public.public_course_catalog SET (security_invoker = true);

REVOKE ALL ON FUNCTION public.acad_enroll_after_payment(uuid, text, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.acad_is_admin() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.acad_is_teacher_or_admin() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.acad_update_lesson_progress(uuid, integer, integer, boolean) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.acad_enroll_after_payment(uuid, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.acad_is_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.acad_is_teacher_or_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.acad_update_lesson_progress(uuid, integer, integer, boolean) TO authenticated;
