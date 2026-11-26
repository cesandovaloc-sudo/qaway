-- Fase 1 Centro de Comunicación/Notificaciones Hub
-- Objetivo: notificaciones in-app persistidas, multi-tenant, RLS, Realtime.
-- Regla: persistir antes de emitir realtime; no destructivo; prefijo hub_ por colisión.

begin;

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- 1) Eventos de comunicación
-- ---------------------------------------------------------------------------
create table if not exists public.hub_communication_events (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  app_slug text not null default 'hub',
  event_type text not null,
  entity_type text,
  entity_id text,
  actor_user_id uuid references auth.users(id) on delete set null,
  title text not null,
  body text,
  priority text not null default 'MEDIUM' check (priority in ('LOW','MEDIUM','HIGH','CRITICAL')),
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_hub_comm_events_tenant_created
  on public.hub_communication_events(tenant_id, created_at desc);
create index if not exists idx_hub_comm_events_actor
  on public.hub_communication_events(actor_user_id, created_at desc);
create index if not exists idx_hub_comm_events_entity
  on public.hub_communication_events(tenant_id, entity_type, entity_id);

-- ---------------------------------------------------------------------------
-- 2) Notificación canónica
-- ---------------------------------------------------------------------------
create table if not exists public.hub_notifications (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.hub_communication_events(id) on delete cascade,
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  app_slug text not null default 'hub',
  type text not null default 'custom',
  priority text not null default 'MEDIUM' check (priority in ('LOW','MEDIUM','HIGH','CRITICAL')),
  title text not null,
  message text,
  link text,
  source text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists idx_hub_notifications_tenant_created
  on public.hub_notifications(tenant_id, created_at desc);
create index if not exists idx_hub_notifications_event
  on public.hub_notifications(event_id);

-- ---------------------------------------------------------------------------
-- 3) Destinatarios / inbox por usuario
-- ---------------------------------------------------------------------------
create table if not exists public.hub_notification_recipients (
  id uuid primary key default gen_random_uuid(),
  notification_id uuid not null references public.hub_notifications(id) on delete cascade,
  event_id uuid not null references public.hub_communication_events(id) on delete cascade,
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  recipient_user_id uuid not null references auth.users(id) on delete cascade,
  is_read boolean not null default false,
  read_at timestamptz,
  delivery jsonb not null default '[]'::jsonb,
  task_response_status text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (notification_id, recipient_user_id)
);

create index if not exists idx_hub_notif_recip_user_created
  on public.hub_notification_recipients(recipient_user_id, created_at desc);
create index if not exists idx_hub_notif_recip_tenant_created
  on public.hub_notification_recipients(tenant_id, created_at desc);
create index if not exists idx_hub_notif_recip_user_unread
  on public.hub_notification_recipients(recipient_user_id, is_read, created_at desc);

-- ---------------------------------------------------------------------------
-- 4) Preferencias mínimas
-- ---------------------------------------------------------------------------
create table if not exists public.hub_notification_preferences (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  sound_enabled boolean not null default true,
  in_app_enabled boolean not null default true,
  email_enabled boolean not null default false,
  whatsapp_enabled boolean not null default false,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tenant_id, user_id)
);

create index if not exists idx_hub_notif_prefs_user
  on public.hub_notification_preferences(user_id, tenant_id);

-- ---------------------------------------------------------------------------
-- 5) updated_at trigger helper
-- ---------------------------------------------------------------------------
create or replace function public.hub_set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_hub_notification_recipients_updated_at on public.hub_notification_recipients;
create trigger trg_hub_notification_recipients_updated_at
before update on public.hub_notification_recipients
for each row execute function public.hub_set_updated_at();

drop trigger if exists trg_hub_notification_preferences_updated_at on public.hub_notification_preferences;
create trigger trg_hub_notification_preferences_updated_at
before update on public.hub_notification_preferences
for each row execute function public.hub_set_updated_at();

-- ---------------------------------------------------------------------------
-- 6) RLS
-- ---------------------------------------------------------------------------
alter table public.hub_communication_events enable row level security;
alter table public.hub_notifications enable row level security;
alter table public.hub_notification_recipients enable row level security;
alter table public.hub_notification_preferences enable row level security;

-- Events: tenant members can read events in active/own tenant; inserts allowed for active members.
drop policy if exists hub_comm_events_select on public.hub_communication_events;
create policy hub_comm_events_select on public.hub_communication_events
for select to authenticated
using (
  public.has_active_tenant_membership(auth.uid(), tenant_id)
);

drop policy if exists hub_comm_events_insert on public.hub_communication_events;
create policy hub_comm_events_insert on public.hub_communication_events
for insert to authenticated
with check (
  public.has_active_tenant_membership(auth.uid(), tenant_id)
  and (actor_user_id is null or actor_user_id = auth.uid())
);

-- Notifications: visible if recipient owns a recipient row or user is tenant admin/member in that tenant.
drop policy if exists hub_notifications_select on public.hub_notifications;
create policy hub_notifications_select on public.hub_notifications
for select to authenticated
using (
  exists (
    select 1 from public.hub_notification_recipients r
    where r.notification_id = hub_notifications.id
      and r.recipient_user_id = auth.uid()
  )
  or public.has_active_tenant_membership(auth.uid(), tenant_id)
);

drop policy if exists hub_notifications_insert on public.hub_notifications;
create policy hub_notifications_insert on public.hub_notifications
for insert to authenticated
with check (
  public.has_active_tenant_membership(auth.uid(), tenant_id)
  and (created_by is null or created_by = auth.uid())
);

-- Recipients: owner can read/update own rows; tenant active members can insert recipients in tenant.
drop policy if exists hub_notif_recip_select_own on public.hub_notification_recipients;
create policy hub_notif_recip_select_own on public.hub_notification_recipients
for select to authenticated
using (
  recipient_user_id = auth.uid()
  or public.is_tenant_admin()
);

drop policy if exists hub_notif_recip_insert_member on public.hub_notification_recipients;
create policy hub_notif_recip_insert_member on public.hub_notification_recipients
for insert to authenticated
with check (
  public.has_active_tenant_membership(auth.uid(), tenant_id)
);

drop policy if exists hub_notif_recip_update_own on public.hub_notification_recipients;
create policy hub_notif_recip_update_own on public.hub_notification_recipients
for update to authenticated
using (recipient_user_id = auth.uid())
with check (recipient_user_id = auth.uid());

-- Preferences: owner only.
drop policy if exists hub_notif_prefs_select_own on public.hub_notification_preferences;
create policy hub_notif_prefs_select_own on public.hub_notification_preferences
for select to authenticated
using (user_id = auth.uid());

drop policy if exists hub_notif_prefs_insert_own on public.hub_notification_preferences;
create policy hub_notif_prefs_insert_own on public.hub_notification_preferences
for insert to authenticated
with check (
  user_id = auth.uid()
  and public.has_active_tenant_membership(auth.uid(), tenant_id)
);

drop policy if exists hub_notif_prefs_update_own on public.hub_notification_preferences;
create policy hub_notif_prefs_update_own on public.hub_notification_preferences
for update to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- 7) Grants
-- ---------------------------------------------------------------------------
grant select, insert on public.hub_communication_events to authenticated;
grant select, insert on public.hub_notifications to authenticated;
grant select, insert, update on public.hub_notification_recipients to authenticated;
grant select, insert, update on public.hub_notification_preferences to authenticated;

-- ---------------------------------------------------------------------------
-- 8) Realtime publication (idempotent)
-- ---------------------------------------------------------------------------
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'hub_notification_recipients'
    ) then
      alter publication supabase_realtime add table public.hub_notification_recipients;
    end if;
  end if;
exception when others then
  -- Do not fail migration if publication management is restricted; document as pending.
  raise notice 'No se pudo agregar hub_notification_recipients a supabase_realtime: %', sqlerrm;
end $$;

commit;