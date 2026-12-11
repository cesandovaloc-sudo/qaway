-- Consultas de validación negativas para ejecutar con sesiones autenticadas
-- de cada tenant. No modifica datos.

-- 1. Catálogo global no debe devolver cursos privados:
-- select id from public.acad_courses where tenant_id is not null;
-- Resultado esperado para catálogo público: 0 filas.

-- 2. Un administrador de Tenant A no debe ver registros tenant de Tenant B:
-- select id, tenant_id from public.acad_courses where tenant_id = '<TENANT_B>';
-- Resultado esperado ejecutando con identidad de Tenant A: 0 filas.

-- 3. Un administrador de Tenant A no debe actualizar pagos de Tenant B:
-- update public.acad_payments set notes = 'cross-tenant-negative-test'
-- where tenant_id = '<TENANT_B>' returning id;
-- Resultado esperado: 0 filas o error RLS.

-- 4. Un usuario anónimo no debe leer cursos privados:
-- ejecutar con rol anon:
-- select id from public.acad_courses where tenant_id is not null;
-- Resultado esperado: 0 filas.
