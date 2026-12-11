-- Migración ejecutada y validada en Supabase (2026-12-11): Success. No rows returned
-- Objetivo: permitir áreas propias por sede/UGEL en public.gp_areas (bloque 23).
-- Base: gp_areas creada en 20261210190000_gp_areas_y_area_id_sede_miembros.sql.
-- No re-ejecutar: es idempotente, pero ya está aplicada.

begin;

-- 1) Columna sede_id: NULL = área de la Matriz / Sede Principal; UUID = área propia de una sede.
alter table public.gp_areas
  add column if not exists sede_id uuid null
  references public.gp_sedes(id) on delete cascade;

-- 2) Índices de consulta y de FK.
create index if not exists idx_gp_areas_empresa_sede
  on public.gp_areas (empresa_id, sede_id);

create index if not exists idx_gp_areas_sede_id
  on public.gp_areas (sede_id);

-- 3) Código único por ámbito (sede_id nullable).
--    Matriz (sede_id IS NULL): único por (empresa_id, codigo).
--    Sede (sede_id NOT NULL): único por (empresa_id, sede_id, codigo).
create unique index if not exists uq_gp_areas_matriz_codigo
  on public.gp_areas (empresa_id, codigo)
  where sede_id is null and codigo is not null;

create unique index if not exists uq_gp_areas_sede_codigo
  on public.gp_areas (empresa_id, sede_id, codigo)
  where sede_id is not null and codigo is not null;

-- 4) El área padre no puede cruzar de ámbito (empresa + sede).
create or replace function public.gp_areas_validar_parent_ambito()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_empresa uuid;
  v_sede uuid;
begin
  if new.parent_id is null then
    return new;
  end if;

  select empresa_id, sede_id into v_empresa, v_sede
  from public.gp_areas
  where id = new.parent_id;

  if v_empresa is null then
    raise exception 'El área padre % no existe', new.parent_id;
  end if;

  if v_empresa <> new.empresa_id or coalesce(v_sede, '00000000-0000-0000-0000-000000000000'::uuid) <> coalesce(new.sede_id, '00000000-0000-0000-0000-000000000000'::uuid) then
    raise exception 'El área padre debe pertenecer al mismo ámbito (empresa y sede) que el área hija';
  end if;

  return new;
end $$;

drop trigger if exists trg_gp_areas_parent_ambito on public.gp_areas;
create trigger trg_gp_areas_parent_ambito
  before insert or update of parent_id, empresa_id, sede_id on public.gp_areas
  for each row execute function public.gp_areas_validar_parent_ambito();

-- 5) RLS: las políticas de 20261210190000 ya filtran por empresa_id.
--    sede_id es un sub-ámbito dentro de la misma empresa, así que no se crean
--    políticas nuevas ni se relajan las existentes.

commit;

-- Rollback:
-- drop trigger if exists trg_gp_areas_parent_ambito on public.gp_areas;
-- drop function if exists public.gp_areas_validar_parent_ambito();
-- drop index if exists public.uq_gp_areas_sede_codigo;
-- drop index if exists public.uq_gp_areas_matriz_codigo;
-- drop index if exists public.idx_gp_areas_sede_id;
-- drop index if exists public.idx_gp_areas_empresa_sede;
-- alter table public.gp_areas drop column if exists sede_id;
