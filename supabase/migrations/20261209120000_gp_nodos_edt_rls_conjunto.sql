-- 19 · Cronograma: RLS de lectura en forma de conjunto para gp_nodos_edt
-- [EJECUTADO Y VALIDADO 09-12-2026] SQL Editor de Supabase (proyecto qrusdsqgygfolxfrafyd).
-- Medición: 18.382 ms -> 6,583 ms con el mismo usuario y proyecto.
-- Paridad de filas: 6.704 antes y 6.704 después (ningún usuario perdió acceso).
-- Evidencia: docs/19-Correccion_cronograma_timeout/19.3-Cambios_y_validacion.md
--
-- Motivo: la política aplicaba gp_is_platform_admin() + gp_is_empresa_member(empresa_id)
-- + gp_is_project_member(proyecto_id) por fila (6.704 filas = 18 s, timeout).
-- Ahora el permiso se calcula una vez por consulta (InitPlan + subplanes hasheados).
-- Las reglas de seguridad son las mismas: admin de plataforma, miembro de empresa con
-- rol en 'gestor-proyectos' y suscripción vigente, o miembro activo del proyecto.
--
-- Origen: docs/19-Correccion_cronograma_timeout/

begin;

create or replace function public.gp_mis_empresas()
returns setof uuid language sql stable security definer set search_path = public
as $$
  select r.tenant_id
  from public.user_app_roles r
  join public.app_catalog a on a.id = r.app_id
  where r.user_id = auth.uid()
    and a.slug = 'gestor-proyectos'
    and public.user_can_use_app('gestor-proyectos');
$$;

create or replace function public.gp_mis_proyectos()
returns setof uuid language sql stable security definer set search_path = public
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

create index if not exists idx_gp_nodos_edt_proyecto_orden
  on public.gp_nodos_edt (proyecto_id, orden) where is_deleted = false;
create index if not exists idx_gp_pm_r_proyecto_estado
  on public.gp_proyecto_miembros_r (proyecto_id, estado);
create index if not exists idx_gp_personas_user_id
  on public.gp_personas (user_id);
create index if not exists idx_user_app_roles_user_tenant
  on public.user_app_roles (user_id, tenant_id);

drop policy if exists gp_nodos_edt_select on public.gp_nodos_edt;

create policy gp_nodos_edt_select on public.gp_nodos_edt
  for select
  using (
    (select public.gp_is_platform_admin())
    or empresa_id in (select public.gp_mis_empresas())
    or proyecto_id in (select public.gp_mis_proyectos())
  );

commit;

-- Rollback (solo si hiciera falta):
-- begin;
-- drop policy if exists gp_nodos_edt_select on public.gp_nodos_edt;
-- create policy gp_nodos_edt_select on public.gp_nodos_edt for select
--   using (public.gp_is_platform_admin()
--          or public.gp_is_empresa_member(empresa_id)
--          or public.gp_is_project_member(proyecto_id));
-- commit;
