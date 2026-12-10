-- ============================================================
-- Migración: renombrar public.campaigns -> public.crm_campaigns
-- Módulo: CRM (1-qawayLab-CRM)
-- Fecha: 2026-12-02
-- Idempotente: solo actúa si la tabla vieja existe y la nueva no.
-- ============================================================

do $$
begin
  if exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'campaigns'
  ) and not exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'crm_campaigns'
  ) then
    alter table public.campaigns rename to crm_campaigns;
  end if;
end $$;

do $$
begin
  if exists (
    select 1 from pg_indexes
    where schemaname = 'public' and indexname = 'idx_campaigns_tenant'
  ) then
    alter index public.idx_campaigns_tenant rename to idx_crm_campaigns_tenant;
  end if;
end $$;

do $$
begin
  if exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'crm_campaigns'
      and policyname = 'campaigns_all_policy'
  ) then
    alter policy campaigns_all_policy on public.crm_campaigns
      rename to crm_campaigns_all_policy;
  end if;
end $$;

comment on table public.crm_campaigns is
  'Campañas del CRM (namespaced). Renombrada desde public.campaigns el 2026-12-02.';

-- Verificación (ejecutar después):
-- select to_regclass('public.crm_campaigns') as tabla_nueva,
--        to_regclass('public.campaigns')      as tabla_vieja;