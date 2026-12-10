-- BORRADOR FASE 1 (SIN EJECUTAR)
-- Objetivo: Crear public.gp_areas, migrar áreas desde gp_sedes y agregar area_id a gp_sede_miembros.
-- Validado con supabase-postgres-best-practices (schema-foreign-key-indexes, schema-constraints, security-rls-performance).

-- 1. Tabla dedicada para el organigrama de áreas
create table if not exists public.gp_areas (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null,
  parent_id uuid null references public.gp_areas(id) on delete cascade,
  nombre text not null,
  codigo text null,
  orden integer not null default 0,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Índices dedicados para consultas por empresa y jerarquía
create index if not exists idx_gp_areas_empresa_id
  on public.gp_areas (empresa_id);

create index if not exists idx_gp_areas_parent_id
  on public.gp_areas (parent_id);

-- 3. RLS optimizado (InitPlan con SELECT)
alter table public.gp_areas enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'gp_areas'
      and policyname = 'gp_areas_select_empresa'
  ) then
    create policy gp_areas_select_empresa
      on public.gp_areas
      for select
      to authenticated
      using (
        (select public.gp_is_platform_admin())
        or (select public.gp_is_empresa_member(empresa_id))
      );
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'gp_areas'
      and policyname = 'gp_areas_manage_admin'
  ) then
    create policy gp_areas_manage_admin
      on public.gp_areas
      for all
      to authenticated
      using (
        (select public.gp_is_platform_admin())
        or (select public.gp_empresa_has_role(empresa_id, array['owner','admin']))
      )
      with check (
        (select public.gp_is_platform_admin())
        or (select public.gp_empresa_has_role(empresa_id, array['owner','admin']))
      );
  end if;
end $$;

-- 4. Copia idempotente de áreas actuales desde gp_sedes (conservando id y parent_id)
insert into public.gp_areas (id, empresa_id, parent_id, nombre, codigo, orden, metadata)
select
  s.id,
  s.empresa_id,
  case
    when p.id is not null and p.tipo_codigo = 'area' then s.sede_padre_id
    else null
  end as parent_id,
  s.nombre,
  null as codigo,
  coalesce(s.orden, 0),
  coalesce(s.metadata, '{}'::jsonb)
from public.gp_sedes s
left join public.gp_sedes p on p.id = s.sede_padre_id
where s.tipo_codigo = 'area'
on conflict (id) do nothing;

-- 5. Columna area_id en gp_sede_miembros con FK exclusiva a gp_areas + índice
do $$
begin
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public'
      and table_name = 'gp_sede_miembros'
      and column_name = 'area_id'
  ) then
    alter table public.gp_sede_miembros
      add column area_id uuid null references public.gp_areas(id) on delete set null;
  end if;
end $$;

create index if not exists idx_gp_sede_miembros_area_id
  on public.gp_sede_miembros (area_id);
