-- ============================================================
-- CLINICA FASE 3 — RLS con get_auth_tenant_id + cli_contactos
-- [EJECUTADO Y VALIDADO EN BASE] el 2026-12-14
-- App: Clínica (6-clinicas)
-- ============================================================

begin;

set local lock_timeout = '15s';

-- 1. Reemplazar get_current_tenant_id() por get_auth_tenant_id() en las 10 tablas cli_*.
do $$
declare
  t text;
begin
  foreach t in array array[
    'cli_configuracion','cli_pacientes','cli_consultas','cli_diagnosticos',
    'cli_recetas','cli_vacunas','cli_alergias','cli_documentos_medicos',
    'cli_recordatorios','cli_links_compartidos'
  ] loop
    execute format('drop policy if exists %I on public.%I;', t || '_tenant_select', t);
    execute format('create policy %I on public.%I for select to authenticated using (empresa_id = public.get_auth_tenant_id() and is_deleted = false);', t || '_tenant_select', t);
    execute format('drop policy if exists %I on public.%I;', t || '_tenant_insert', t);
    execute format('create policy %I on public.%I for insert to authenticated with check (empresa_id = public.get_auth_tenant_id());', t || '_tenant_insert', t);
    execute format('drop policy if exists %I on public.%I;', t || '_tenant_update', t);
    execute format('create policy %I on public.%I for update to authenticated using (empresa_id = public.get_auth_tenant_id()) with check (empresa_id = public.get_auth_tenant_id());', t || '_tenant_update', t);
    execute format('drop policy if exists %I on public.%I;', t || '_tenant_delete', t);
    execute format('create policy %I on public.%I for delete to authenticated using (empresa_id = public.get_auth_tenant_id());', t || '_tenant_delete', t);
  end loop;
end $$;

-- 2. Tabla cli_contactos (contacto del dueño, distinto a customers).
create table if not exists public.cli_contactos (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.core_tenants(id) on delete cascade,
  customer_id uuid references public.hub_customers(id) on delete set null,
  full_name text not null,
  email text,
  phone text,
  notes text,
  is_deleted boolean not null default false,
  created_by uuid references auth.users(id),
  updated_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_cli_contactos_empresa on public.cli_contactos(empresa_id);

drop trigger if exists trg_cli_contactos_updated_at on public.cli_contactos;
create trigger trg_cli_contactos_updated_at
  before update on public.cli_contactos
  for each row execute function public.cli_set_updated_at();

alter table public.cli_contactos enable row level security;
revoke all on public.cli_contactos from anon;
drop policy if exists cli_contactos_tenant_select on public.cli_contactos;
create policy cli_contactos_tenant_select on public.cli_contactos
  for select to authenticated
  using (empresa_id = public.get_auth_tenant_id() and is_deleted = false);
drop policy if exists cli_contactos_tenant_insert on public.cli_contactos;
create policy cli_contactos_tenant_insert on public.cli_contactos
  for insert to authenticated
  with check (empresa_id = public.get_auth_tenant_id());
drop policy if exists cli_contactos_tenant_update on public.cli_contactos;
create policy cli_contactos_tenant_update on public.cli_contactos
  for update to authenticated
  using (empresa_id = public.get_auth_tenant_id())
  with check (empresa_id = public.get_auth_tenant_id());
drop policy if exists cli_contactos_tenant_delete on public.cli_contactos;
create policy cli_contactos_tenant_delete on public.cli_contactos
  for delete to authenticated
  using (empresa_id = public.get_auth_tenant_id());

-- 3. Control.
select count(*) as politicas_con_funcion_vieja
from pg_policies
where schemaname = 'public'
  and (tablename like 'cli_%')
  and (qual ilike '%get_current_tenant_id%' or with_check ilike '%get_current_tenant_id%');

commit;

-- RESULTADO DE LA EJECUCION (2026-12-14)
-- politicas_con_funcion_vieja = 0
