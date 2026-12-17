-- Performance indexes for Academy admin dashboard range filters.
-- The dashboard filters enrollments/progress/submissions/certificates by date
-- (last 7/30/90 days or all history). Without these, Postgres scans full
-- tables and the nested tenant joins get slow on larger datasets.

CREATE INDEX IF NOT EXISTS idx_acad_enrollments_enrolled_at
  ON public.acad_enrollments (enrolled_at);

CREATE INDEX IF NOT EXISTS idx_acad_enrollments_tenant_enrolled_at
  ON public.acad_enrollments (tenant_id, enrolled_at);

CREATE INDEX IF NOT EXISTS idx_acad_certificates_issued_at
  ON public.acad_certificates (issued_at);

CREATE INDEX IF NOT EXISTS idx_acad_certificates_tenant_issued_at
  ON public.acad_certificates (tenant_id, issued_at);

CREATE INDEX IF NOT EXISTS idx_acad_progress_updated_at
  ON public.acad_progress (updated_at);

CREATE INDEX IF NOT EXISTS idx_acad_submissions_submitted_at
  ON public.acad_submissions (submitted_at);

CREATE INDEX IF NOT EXISTS idx_acad_courses_tenant_created_at
  ON public.acad_courses (tenant_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_acad_activity_logs_created_at
  ON public.acad_activity_logs (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_acad_activity_logs_tenant_created_at
  ON public.acad_activity_logs (tenant_id, created_at DESC);
