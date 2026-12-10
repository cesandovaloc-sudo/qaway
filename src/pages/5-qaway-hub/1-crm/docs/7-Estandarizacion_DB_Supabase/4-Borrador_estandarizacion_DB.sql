-- ============================================================
-- EJECUTADO Y VALIDADO — Estandarización DB CRM (2026-12-03)
-- Módulo: 1-qawayLab-CRM
-- Fecha propuesta: 2026-12-03
-- Objetivo: alinear public.leads y public.crm_campaigns al estándar Hub §5.3
--   (prefijo crm_, empresa_id NOT NULL, columnas estándar, trigger updated_at,
--    índices, RLS estricto TO authenticated, cero acceso anon).
-- Ejecutado via Supabase CLI (supabase db query --linked). Registrado en supabase/migrations/20261203130000_crm_estandarizacion_db.sql
-- ============================================================

-- ─── 0. Backfill / verificación previa (ejecutar antes si se desea) ─
-- select count(*) from public.leads where tenant_id is null;
-- select whatsapp, count(*) from public.leads group by whatsapp having count(*) > 1;

-- ─── 1. Renombrar tabla leads -> crm_leads ───────────────────
do $$
begin
  if exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'leads'
  ) and not exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'crm_leads'
  ) then
    alter table public.leads rename to crm_leads;
  end if;
end $$;

-- ─── 2. Renombrar tenant_id -> empresa_id ─────────────────────
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'crm_leads' and column_name = 'tenant_id'
  ) and not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'crm_leads' and column_name = 'empresa_id'
  ) then
    alter table public.crm_leads rename column tenant_id to empresa_id;
  end if;
end $$;

do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'crm_campaigns' and column_name = 'tenant_id'
  ) and not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'crm_campaigns' and column_name = 'empresa_id'
  ) then
    alter table public.crm_campaigns rename column tenant_id to empresa_id;
  end if;
end $$;

-- ─── 3. Backfill empresa_id nulo -> Master Tenant ─────────────
update public.crm_leads
set empresa_id = '00000000-0000-0000-0000-000000000001'
where empresa_id is null;

update public.crm_campaigns
set empresa_id = '00000000-0000-0000-0000-000000000001'
where empresa_id is null;

-- ─── 4. NOT NULL + FK sobre empresa_id ───────────────────────
alter table public.crm_leads
  alter column empresa_id set not null;

alter table public.crm_campaigns
  alter column empresa_id set not null;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'crm_leads_empresa_id_fkey' and conrelid = 'public.crm_leads'::regclass
  ) then
    alter table public.crm_leads
      add constraint crm_leads_empresa_id_fkey
      foreign key (empresa_id) references public.tenants(id) on delete cascade;
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'crm_campaigns_empresa_id_fkey' and conrelid = 'public.crm_campaigns'::regclass
  ) then
    alter table public.crm_campaigns
      add constraint crm_campaigns_empresa_id_fkey
      foreign key (empresa_id) references public.tenants(id) on delete cascade;
  end if;
end $$;

-- ─── 5. Columnas estándar ────────────────────────────────────
alter table public.crm_leads
  add column if not exists created_by uuid references auth.users(id) on delete set null,
  add column if not exists updated_by uuid references auth.users(id) on delete set null,
  add column if not exists is_deleted boolean not null default false,
  add column if not exists metadata jsonb not null default '{}'::jsonb;

alter table public.crm_campaigns
  add column if not exists created_by uuid references auth.users(id) on delete set null,
  add column if not exists updated_by uuid references auth.users(id) on delete set null,
  add column if not exists is_deleted boolean not null default false,
  add column if not exists metadata jsonb not null default '{}'::jsonb;

-- ─── 6. Trigger updated_at ───────────────────────────────────
drop trigger if exists trg_crm_leads_updated_at on public.crm_leads;
create trigger trg_crm_leads_updated_at
  before update on public.crm_leads
  for each row execute function public.hub_set_updated_at();

drop trigger if exists trg_crm_campaigns_updated_at on public.crm_campaigns;
create trigger trg_crm_campaigns_updated_at
  before update on public.crm_campaigns
  for each row execute function public.hub_set_updated_at();

-- ─── 7. Índices ──────────────────────────────────────────────
create index if not exists idx_crm_leads_empresa_id
  on public.crm_leads (empresa_id);

create index if not exists idx_crm_leads_empresa_status
  on public.crm_leads (empresa_id, status);

create index if not exists idx_crm_leads_whatsapp
  on public.crm_leads (whatsapp);

create index if not exists idx_crm_campaigns_empresa_id
  on public.crm_campaigns (empresa_id);

-- UNIQUE parcial (verificar duplicados antes de aplicar):
-- create unique index if not exists uq_crm_leads_empresa_whatsapp
--   on public.crm_leads (empresa_id, whatsapp)
--   where is_deleted = false;

-- ─── 8. Renombrar índices legacy (opcional) ─────────────────
do $$
begin
  if exists (
    select 1 from pg_indexes where schemaname = 'public' and indexname = 'idx_leads_tenant_status'
  ) then
    alter index public.idx_leads_tenant_status rename to idx_crm_leads_empresa_status_legacy;
  end if;
end $$;

-- ─── 9. RLS estricto TO authenticated ────────────────────────
alter table public.crm_leads enable row level security;
alter table public.crm_campaigns enable row level security;

-- Limpiar políticas previas permisivas / abiertas
drop policy if exists "leads_read_policy" on public.crm_leads;
drop policy if exists "leads_all_policy" on public.crm_leads;
drop policy if exists "leads_tenant_select" on public.crm_leads;
drop policy if exists "leads_tenant_insert" on public.crm_leads;
drop policy if exists "leads_tenant_update" on public.crm_leads;
drop policy if exists "leads_tenant_delete" on public.crm_leads;
drop policy if exists "crm_leads_select" on public.crm_leads;
drop policy if exists "crm_leads_insert" on public.crm_leads;
drop policy if exists "crm_leads_update" on public.crm_leads;
drop policy if exists "crm_leads_delete" on public.crm_leads;

drop policy if exists "campaigns_all_policy" on public.crm_campaigns;
drop policy if exists "campaigns_tenant_select" on public.crm_campaigns;
drop policy if exists "campaigns_tenant_modify" on public.crm_campaigns;
drop policy if exists "crm_campaigns_select" on public.crm_campaigns;
drop policy if exists "crm_campaigns_insert" on public.crm_campaigns;
drop policy if exists "crm_campaigns_update" on public.crm_campaigns;
drop policy if exists "crm_campaigns_delete" on public.crm_campaigns;

-- crm_leads: solo authenticated, aislado por empresa
create policy "crm_leads_select" on public.crm_leads
  for select to authenticated
  using (public.is_admin() or empresa_id = public.get_auth_tenant_id());

create policy "crm_leads_insert" on public.crm_leads
  for insert to authenticated
  with check (public.is_admin() or empresa_id = public.get_auth_tenant_id());

create policy "crm_leads_update" on public.crm_leads
  for update to authenticated
  using (public.is_admin() or empresa_id = public.get_auth_tenant_id())
  with check (public.is_admin() or empresa_id = public.get_auth_tenant_id());

create policy "crm_leads_delete" on public.crm_leads
  for delete to authenticated
  using (public.is_admin() or empresa_id = public.get_auth_tenant_id());

-- crm_campaigns: solo authenticated, aislado por empresa
create policy "crm_campaigns_select" on public.crm_campaigns
  for select to authenticated
  using (public.is_admin() or empresa_id = public.get_auth_tenant_id());

create policy "crm_campaigns_insert" on public.crm_campaigns
  for insert to authenticated
  with check (public.is_admin() or empresa_id = public.get_auth_tenant_id());

create policy "crm_campaigns_update" on public.crm_campaigns
  for update to authenticated
  using (public.is_admin() or empresa_id = public.get_auth_tenant_id())
  with check (public.is_admin() or empresa_id = public.get_auth_tenant_id());

create policy "crm_campaigns_delete" on public.crm_campaigns
  for delete to authenticated
  using (public.is_admin() or empresa_id = public.get_auth_tenant_id());

-- Revocar acceso a anon
revoke all on public.crm_leads from anon;
revoke all on public.crm_campaigns from anon;

-- ─── 10. Catálogos _c (OPCIONAL — descomentar si se decide) ──
-- create table if not exists public.crm_lead_estados_c (
--   id uuid primary key default gen_random_uuid(),
--   empresa_id uuid not null references public.tenants(id) on delete cascade,
--   codigo text not null,
--   nombre text not null,
--   activo boolean not null default true,
--   orden int not null default 0,
--   is_deleted boolean not null default false,
--   metadata jsonb not null default '{}'::jsonb,
--   created_at timestamptz not null default now(),
--   updated_at timestamptz not null default now()
-- );
-- create unique index if not exists uq_crm_lead_estados_c_empresa_codigo
--   on public.crm_lead_estados_c (empresa_id, codigo) where is_deleted = false;
-- alter table public.crm_lead_estados_c enable row level security;
-- create policy "crm_lead_estados_c_select" on public.crm_lead_estados_c
--   for select to authenticated using (public.is_admin() or empresa_id = public.get_auth_tenant_id());
-- revoke all on public.crm_lead_estados_c from anon;

-- ============================================================
-- FIN BORRADOR — NO EJECUTADO
-- ============================================================
-- ─── 9b. Políticas residuales + metadata NOT NULL (ajuste ejecución) ─
drop policy if exists "Permitir inserción desde Backend" on public.crm_leads;
drop policy if exists "Permitir lectura desde Backend" on public.crm_leads;
update public.crm_leads set metadata = '{}'::jsonb where metadata is null;
alter table public.crm_leads alter column metadata set default '{}'::jsonb;
alter table public.crm_leads alter column metadata set not null;
revoke all on public.crm_leads from anon;
revoke all on public.crm_campaigns from anon;
