-- [EJECUTADO Y VALIDADO 2026-12-12] — el responsable ejecutó el SQL y devolvió
-- las 3 políticas con verifica_llave = true: gp_areas, gp_sedes y
-- gp_config_gestion_proyectos. No volver a ejecutar: es idempotente, pero ya está.
-- Objetivo: permitir que el admin delegue la gestión de organización y sedes en
-- otro usuario con la llave `gp.administrar_organizacion`, sin darle el rol admin.
-- Base: gpPermisosService.ts (LLAVES_V1) y el helper public.gp_empresa_has_permission.
-- Diseño: SOLO se agregan políticas. Las existentes no se tocan; RLS combina por OR.
-- Para retirar la delegación basta con borrar las 3 políticas de este archivo.

begin;

-- 1) Áreas del Paso 1 y áreas propias de cada sede.
drop policy if exists gp_areas_manage_organizacion on public.gp_areas;
create policy gp_areas_manage_organizacion
  on public.gp_areas
  for all
  to authenticated
  using (public.gp_empresa_has_permission(empresa_id, 'gp.administrar_organizacion'))
  with check (public.gp_empresa_has_permission(empresa_id, 'gp.administrar_organizacion'));

-- 2) Sedes: alta, edición y borrado desde la pestaña Organización y Sedes.
drop policy if exists gp_sedes_manage_organizacion on public.gp_sedes;
create policy gp_sedes_manage_organizacion
  on public.gp_sedes
  for all
  to authenticated
  using (public.gp_empresa_has_permission(empresa_id, 'gp.administrar_organizacion'))
  with check (public.gp_empresa_has_permission(empresa_id, 'gp.administrar_organizacion'));

-- 3) Configuración del Gestor que esa pestaña guarda: los dos checks de
--    organización (metadata) y el modo de sedes.
drop policy if exists gp_config_gestion_proyectos_manage_organizacion on public.gp_config_gestion_proyectos;
create policy gp_config_gestion_proyectos_manage_organizacion
  on public.gp_config_gestion_proyectos
  for all
  to authenticated
  using (public.gp_empresa_has_permission(empresa_id, 'gp.administrar_organizacion'))
  with check (public.gp_empresa_has_permission(empresa_id, 'gp.administrar_organizacion'));

commit;

-- Verificación: 3 filas con verifica_llave = true
select tablename, policyname, cmd,
       (coalesce(qual, '') like '%gp.administrar_organizacion%'
        or coalesce(with_check, '') like '%gp.administrar_organizacion%') as verifica_llave
from pg_policies
where policyname like '%manage_organizacion'
order by tablename;

-- Rollback:
-- drop policy if exists gp_config_gestion_proyectos_manage_organizacion on public.gp_config_gestion_proyectos;
-- drop policy if exists gp_sedes_manage_organizacion on public.gp_sedes;
-- drop policy if exists gp_areas_manage_organizacion on public.gp_areas;
