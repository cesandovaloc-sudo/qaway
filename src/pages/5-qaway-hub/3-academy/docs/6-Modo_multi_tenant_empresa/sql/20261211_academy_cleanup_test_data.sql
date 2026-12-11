-- BORRADOR DE LIMPIEZA OPERATIVA — ejecutar solo tras confirmación.
-- Datos identificados en docs/2-Rediseno_Panel_y_Certificaciones/3-Cambios_y_validacion.md.

BEGIN;

DELETE FROM public.acad_progress
WHERE student_id = 'e478979a-2c16-49a7-892c-4208b95b4031'
  AND lesson_id IN (
    'b0000101-0000-0000-0000-000000000001',
    'b0000102-0000-0000-0000-000000000001',
    'b0000103-0000-0000-0000-000000000001',
    'b0000104-0000-0000-0000-000000000001',
    'b0000105-0000-0000-0000-000000000001',
    'b0000106-0000-0000-0000-000000000001'
  );

DELETE FROM public.acad_certificates
WHERE id IN (
  'd4d609d6-159b-441a-ac20-c6e644c09b29',
  '4065ad78-bc81-4d84-b9a8-24086c301807'
);

COMMIT;
