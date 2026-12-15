-- [EJECUTADO Y VALIDADO] 2026-12-15 — Resultado: Success. No rows returned
-- Migración registrada en: supabase/migrations/20261215053000_acad_categories_insert_and_covers_bucket.sql
-- 1) Permite a docentes/editores y admins de tenant crear categorías en acad_categories
-- 2) Crea el bucket público `acad_covers` para portadas de cursos (WebP/PNG/JPG)
-- Proyecto Supabase Central: qrusdsqgygfolxfrafyd

BEGIN;

-- 1. Política INSERT para acad_categories (admin plataforma, manager de tenant, o docente/editor del tenant)
DROP POLICY IF EXISTS acad_categories_staff_insert ON public.acad_categories;
CREATE POLICY acad_categories_staff_insert
ON public.acad_categories
FOR INSERT
TO authenticated
WITH CHECK (
  public.acad_is_admin()
  OR public.acad_is_tenant_manager(tenant_id)
  OR (
    tenant_id IS NOT NULL
    AND EXISTS (
      SELECT 1
      FROM public.core_tenant_memberships m
      WHERE m.tenant_id = acad_categories.tenant_id
        AND m.user_id = auth.uid()
        AND m.status = 'active'
        AND m.role IN ('admin', 'editor')
    )
  )
);

-- 2. Bucket público `acad_covers` para portadas de cursos
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
SELECT
  'acad_covers',
  'acad_covers',
  true,
  5242880,
  ARRAY['image/webp', 'image/png', 'image/jpeg']
WHERE NOT EXISTS (
  SELECT 1 FROM storage.buckets WHERE id = 'acad_covers'
);

DROP POLICY IF EXISTS acad_covers_public_read ON storage.objects;
CREATE POLICY acad_covers_public_read
ON storage.objects
FOR SELECT
TO public
USING (bucket_id = 'acad_covers');

DROP POLICY IF EXISTS acad_covers_auth_insert ON storage.objects;
CREATE POLICY acad_covers_auth_insert
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'acad_covers');

DROP POLICY IF EXISTS acad_covers_auth_update ON storage.objects;
CREATE POLICY acad_covers_auth_update
ON storage.objects
FOR UPDATE
TO authenticated
USING (bucket_id = 'acad_covers')
WITH CHECK (bucket_id = 'acad_covers');

COMMIT;
