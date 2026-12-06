-- Registro universal en Observaciones para ítems sin fecha oficial asignada
-- Alcance estricto: SOLO tenant DIGERE (8bbc04cb-f030-48cc-904e-954c5b5af813), proyecto p1.

BEGIN;

UPDATE public.gestor_cronograma_items
SET baseline_end = NULL,
    observaciones = 'Sin fecha oficial de fin asignada',
    updated_at = NOW()
WHERE project_id = 'p1'
  AND tenant_id = '8bbc04cb-f030-48cc-904e-954c5b5af813'
  AND id IN ('pt-2.1', 'pt-6.1', 'pt-6.2', 'pt-6.3', 'pt-6.4', 'pt-7.1', 'pt-8.1', 'pt-8.2', 'pt-9.3');

UPDATE public.gestor_cronograma_items
SET baseline_end = NULL,
    observaciones = 'Sin fecha oficial de inicio ni fin asignada',
    updated_at = NOW()
WHERE project_id = 'p1'
  AND tenant_id = '8bbc04cb-f030-48cc-904e-954c5b5af813'
  AND id IN ('pt-3.1', 'pt-3.2', 'pt-3.3', 'pt-6.5');

COMMIT;
