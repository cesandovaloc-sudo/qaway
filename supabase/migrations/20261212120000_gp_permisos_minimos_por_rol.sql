-- [EJECUTADO Y VALIDADO 2026-12-12] — el trigger existe y apunta a la función:
--   trg_uar_gp_permisos_minimos | gp_permisos_minimos_por_rol
-- No re-ejecutar.
-- Objetivo: que un usuario nuevo del Gestor de Proyectos nazca con las llaves
-- mínimas de su rol, sin que el admin marque permiso por permiso (caso 100 usuarios).
--   · editor    → gp.editar_proyecto + gp.administrar_edt
--   · operativo → ninguna llave (solo tareas)
--   · visor / viewer / guest → ninguna llave
--   · admin     → todo por rol, no necesita llaves
-- Alcance: SOLO filas de user_app_roles de la app 'gestor-proyectos'.
-- No quita llaves: suma las mínimas a las que ya existan (jsonb || jsonb).
-- Aplica solo en INSERT, para no devolver una llave que el admin quitó después.

begin;

create or replace function public.gp_permisos_minimos_por_rol()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_slug text;
  v_min jsonb := '{}'::jsonb;
begin
  select slug into v_slug from public.app_catalog where id = new.app_id;

  if v_slug = 'gestor-proyectos' then
    if new.role = 'editor' then
      v_min := jsonb_build_object(
        'gp.editar_proyecto', true,
        'gp.administrar_edt', true
      );
    end if;
    new.permissions := coalesce(new.permissions, '{}'::jsonb) || v_min;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_uar_gp_permisos_minimos on public.user_app_roles;
create trigger trg_uar_gp_permisos_minimos
  before insert on public.user_app_roles
  for each row execute function public.gp_permisos_minimos_por_rol();

commit;

-- Verificación 1: el trigger existe y apunta a la función.
select t.tgname, p.proname
from pg_trigger t join pg_proc p on p.oid = t.tgfoid
where t.tgname = 'trg_uar_gp_permisos_minimos';

-- Verificación 2: cuántos usuarios 'editor' del Gestor siguen sin llaves.
-- Los que ya existían no cambian (el trigger solo actúa al insertar).
select count(*) as editores_sin_llaves
from public.user_app_roles r
join public.app_catalog a on a.id = r.app_id
where a.slug = 'gestor-proyectos'
  and r.role = 'editor'
  and coalesce(r.permissions, '{}'::jsonb) = '{}'::jsonb;

-- Rollback:
-- drop trigger if exists trg_uar_gp_permisos_minimos on public.user_app_roles;
-- drop function if exists public.gp_permisos_minimos_por_rol();
