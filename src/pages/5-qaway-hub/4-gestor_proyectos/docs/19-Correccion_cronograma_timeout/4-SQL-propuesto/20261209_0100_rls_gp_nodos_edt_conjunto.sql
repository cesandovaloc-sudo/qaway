-- 19 · Corrección del timeout del Cronograma · RLS en forma de conjunto
-- Tabla objetivo (fase 1): public.gp_nodos_edt
-- Fecha: 09-12-2026
-- Estado: PROPUESTO — no ejecutado. No copiar a supabase/migrations/ hasta validar.
-- Documento que lo explica: 19.1-Diagnostico.md y 19.2-Plan_de_accion.md
--
-- Qué hace:
--   1. Crea dos helpers que devuelven LISTAS (empresas y proyectos del usuario).
--   2. Crea índices de apoyo.
--   3. Reescribe la política de lectura con las MISMAS reglas, en forma de conjunto,
--      para que Postgres calcule el permiso una vez por consulta y no una vez por fila.
-- No cambia quién ve qué. Solo cambia cuándo se calcula.
--
-- Medición de partida (mismo usuario, mismo proyecto c9a1f5ee-…):
--   sin RLS (postgres):  4,5 ms
--   con RLS (authenticated): 18.382 ms · 176.105 buffers


-- ============================================================
-- PASO 0 · ANTES — paridad de filas visibles
-- Ejecutar este bloque primero y ANOTAR el número.
-- ============================================================
-- begin;
-- select set_config('request.jwt.claims',
--   json_build_object(
--     'sub', (select id::text from auth.users where email = 'csandoval.digere@gmail.com'),
--     'role', 'authenticated')::text, true);
-- set local role authenticated;
-- select count(*) as filas_visibles_antes from public.gp_nodos_edt
-- where proyecto_id = 'c9a1f5ee-c3af-4771-ba2c-66b3e343e770' and is_deleted = false;
-- rollback;


-- ============================================================
-- PASO 1 · Aplicación (transacción)
-- ============================================================
begin;

-- 1.1 · Empresas del usuario: mismo criterio que gp_is_empresa_member
--       (rol en user_app_roles para la app 'gestor-proyectos' + gate comercial).
create or replace function public.gp_mis_empresas()
returns setof uuid
language sql
stable
security definer
set search_path = public
as $$
  select r.tenant_id
  from public.user_app_roles r
  join public.app_catalog a on a.id = r.app_id
  where r.user_id = auth.uid()
    and a.slug = 'gestor-proyectos'
    and public.user_can_use_app('gestor-proyectos');
$$;

-- 1.2 · Proyectos del usuario: mismo criterio que gp_is_project_member
--       (miembro activo + empresa alineada con la persona).
create or replace function public.gp_mis_proyectos()
returns setof uuid
language sql
stable
security definer
set search_path = public
as $$
  select pm.proyecto_id
  from public.gp_proyecto_miembros_r pm
  join public.gp_personas pe on pe.id = pm.persona_id
  where pm.estado = 'activo'
    and pe.user_id = auth.uid()
    and pe.empresa_id = pm.empresa_id;
$$;

grant execute on function public.gp_mis_empresas() to authenticated;
grant execute on function public.gp_mis_proyectos() to authenticated;

-- 1.3 · Índices de apoyo (idempotentes)
create index if not exists idx_gp_nodos_edt_proyecto_orden
  on public.gp_nodos_edt (proyecto_id, orden) where is_deleted = false;

create index if not exists idx_gp_pm_r_proyecto_estado
  on public.gp_proyecto_miembros_r (proyecto_id, estado);

create index if not exists idx_gp_personas_user_id
  on public.gp_personas (user_id);

create index if not exists idx_user_app_roles_user_tenant
  on public.user_app_roles (user_id, tenant_id);

-- 1.4 · Política de lectura: mismas reglas, evaluación única por consulta
--       (SELECT …) sin correlación → valor calculado al inicio del plan.
--       IN (SELECT …) sin correlación → subplan hasheado, también una sola vez.
drop policy if exists gp_nodos_edt_select on public.gp_nodos_edt;

create policy gp_nodos_edt_select on public.gp_nodos_edt
  for select
  using (
    (select public.gp_is_platform_admin())
    or empresa_id in (select public.gp_mis_empresas())
    or proyecto_id in (select public.gp_mis_proyectos())
  );

commit;


-- ============================================================
-- PASO 2 · DESPUÉS — verificación obligatoria
-- Las dos cifras deben ser iguales a las del PASO 0.
-- ============================================================
-- begin;
-- select set_config('request.jwt.claims',
--   json_build_object(
--     'sub', (select id::text from auth.users where email = 'csandoval.digere@gmail.com'),
--     'role', 'authenticated')::text, true);
-- set local role authenticated;
--
-- select count(*) as filas_visibles_despues from public.gp_nodos_edt
-- where proyecto_id = 'c9a1f5ee-c3af-4771-ba2c-66b3e343e770' and is_deleted = false;
--
-- explain (analyze, buffers, format text)
-- select id from public.gp_nodos_edt
-- where proyecto_id = 'c9a1f5ee-c3af-4771-ba2c-66b3e343e770' and is_deleted = false
-- order by orden nulls last limit 1000;
-- rollback;


-- ============================================================
-- PASO 3 · ROLLBACK (solo si la paridad falla o el tiempo no baja)
-- Restaura la política anterior, tal como está viva hoy.
-- ============================================================
-- begin;
-- drop policy if exists gp_nodos_edt_select on public.gp_nodos_edt;
-- create policy gp_nodos_edt_select on public.gp_nodos_edt
--   for select
--   using (
--     public.gp_is_platform_admin()
--     or public.gp_is_empresa_member(empresa_id)
--     or public.gp_is_project_member(proyecto_id)
--   );
-- commit;
-- Los índices y los helpers nuevos se pueden dejar: no cambian resultados.
