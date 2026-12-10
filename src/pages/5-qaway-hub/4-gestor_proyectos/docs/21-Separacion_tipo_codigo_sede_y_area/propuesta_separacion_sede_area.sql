-- =====================================================================
-- PROPUESTA (sin ejecutar): Separar tipo_codigo en gp_sedes
--   - Paso 1 (Sedes físicas): 'sede_principal' | 'sucursal'
--   - Paso 2 (Áreas del organigrama): 'area'
-- =====================================================================

BEGIN;

-- 1) Asegurar códigos en catálogo gp_tipos_sede_c
INSERT INTO public.gp_tipos_sede_c (codigo, nombre)
VALUES
  ('sucursal', 'Sucursal'),
  ('area', 'Área organizacional')
ON CONFLICT (codigo) DO NOTHING;

-- 2) Normalizar áreas del organigrama (Paso 2) hacia tipo_codigo = 'area'
UPDATE public.gp_sedes
SET tipo_codigo = 'area',
    updated_at = now()
WHERE es_principal = false
  AND (
    tipo_codigo = 'oficina'
    OR metadata ? 'plantilla'
    OR metadata ? 'origen_gestor_unidad_id'
    OR (metadata->>'origen_unit_type') IN ('central', 'oficina', 'jefatura', 'departamento', 'obra')
  );

-- 3) Normalizar sedes físicas externas (Paso 1) de 'sede_operativa' -> 'sucursal'
UPDATE public.gp_sedes
SET tipo_codigo = 'sucursal',
    updated_at = now()
WHERE es_principal = false
  AND tipo_codigo = 'sede_operativa';

COMMIT;
