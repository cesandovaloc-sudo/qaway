-- Borrador SQL (NO EJECUTADO): Bucket privado `acad_resources` para materiales de Academy
-- Proyecto Supabase Central: qrusdsqgygfolxfrafyd
-- Origen: 3-academy/src/lib/services/resources.ts (uploadResource sube a `${courseId}/${lessonId}/...`)
-- Nota: Ejecutar en SQL Editor de Supabase Central y luego mover a supabase/migrations/YYYYMMDDHHMMSS_acad_resources_storage_bucket.sql como [EJECUTADO Y VALIDADO].

BEGIN;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
SELECT
  'acad_resources',
  'acad_resources',
  false,
  52428800,
  ARRAY[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'application/zip',
    'text/plain',
    'text/csv',
    'image/png',
    'image/jpeg',
    'image/webp'
  ]
WHERE NOT EXISTS (
  SELECT 1 FROM storage.buckets WHERE id = 'acad_resources'
);

DROP POLICY IF EXISTS acad_resources_storage_select ON storage.objects;
CREATE POLICY acad_resources_storage_select
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'acad_resources'
  AND (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
  AND public.acad_can_access_course_material(((storage.foldername(name))[1])::uuid)
);

DROP POLICY IF EXISTS acad_resources_storage_insert ON storage.objects;
CREATE POLICY acad_resources_storage_insert
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'acad_resources'
  AND (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
  AND public.acad_can_manage_course(((storage.foldername(name))[1])::uuid)
);

DROP POLICY IF EXISTS acad_resources_storage_update ON storage.objects;
CREATE POLICY acad_resources_storage_update
ON storage.objects
FOR UPDATE
TO authenticated
USING (
  bucket_id = 'acad_resources'
  AND (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
  AND public.acad_can_manage_course(((storage.foldername(name))[1])::uuid)
)
WITH CHECK (
  bucket_id = 'acad_resources'
  AND (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
  AND public.acad_can_manage_course(((storage.foldername(name))[1])::uuid)
);

DROP POLICY IF EXISTS acad_resources_storage_delete ON storage.objects;
CREATE POLICY acad_resources_storage_delete
ON storage.objects
FOR DELETE
TO authenticated
USING (
  bucket_id = 'acad_resources'
  AND (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
  AND public.acad_can_manage_course(((storage.foldername(name))[1])::uuid)
);

COMMIT;
