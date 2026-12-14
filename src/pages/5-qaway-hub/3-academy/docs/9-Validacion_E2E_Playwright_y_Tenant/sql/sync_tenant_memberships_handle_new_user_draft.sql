-- [EJECUTADO Y VALIDADO] 2026-12-14 en Supabase Central. Resultado: Success. No rows returned.
-- Migración acreditada en: supabase/migrations/20261214111600_sync_tenant_memberships_handle_new_user.sql
-- Propósito:
--   1. Actualizar public.handle_new_user() para que al consumir user_invites también registre
--      la membresía activa en public.tenant_memberships (requerida por acad_user_in_tenant,
--      acad_is_tenant_manager, acad_admin_enroll_student y listados multi-tenant).
--   2. Sincronizar (backfill) cualquier usuario existente en public.users con tenant_id asignado
--      que aún no tenga fila en public.tenant_memberships.

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_invite public.user_invites%rowtype;
begin
  select * into v_invite from public.user_invites
  where lower(email) = lower(new.email)
    and accepted_at is null
    and expires_at > now()
  order by created_at desc
  limit 1;

  if found then
    insert into public.users (id, email, full_name, last_name, role, tenant_id)
    values (
      new.id, new.email,
      coalesce(new.raw_user_meta_data ->> 'full_name', new.email),
      coalesce(new.raw_user_meta_data ->> 'last_name', null),
      v_invite.role, v_invite.tenant_id
    )
    on conflict (id) do update set
      email = excluded.email,
      full_name = coalesce(excluded.full_name, public.users.full_name),
      last_name = coalesce(excluded.last_name, public.users.last_name);

    insert into public.tenant_memberships (user_id, tenant_id, role, status, is_default, updated_at)
    values (new.id, v_invite.tenant_id, v_invite.role, 'active', true, now())
    on conflict (user_id, tenant_id) do update
      set role = excluded.role,
          status = 'active',
          updated_at = now();

    insert into public.user_app_roles (user_id, tenant_id, app_id, role)
    select new.id, v_invite.tenant_id, a.id, v_invite.role
    from public.app_catalog a
    where a.slug = any (v_invite.app_slugs)
    on conflict (user_id, tenant_id, app_id) do update set role = excluded.role;

    if v_invite.sede_id is not null and exists (
      select 1 from public.gp_sedes s
      where s.id = v_invite.sede_id
        and s.empresa_id = v_invite.tenant_id
        and s.is_deleted = false
    ) then
      insert into public.gp_sede_miembros (empresa_id, sede_id, area_id, user_id, is_primary, status)
      values (v_invite.tenant_id, v_invite.sede_id, v_invite.area_id, new.id, true, 'active')
      on conflict (sede_id, user_id, area_id) where user_id is not null do update
        set status = 'active', updated_at = now();
    end if;

    update public.user_invites set accepted_at = now() where id = v_invite.id;
  else
    insert into public.users (id, email, full_name, last_name, role, tenant_id)
    values (
      new.id, new.email,
      coalesce(new.raw_user_meta_data ->> 'full_name', new.email),
      coalesce(new.raw_user_meta_data ->> 'last_name', null),
      'viewer', null
    )
    on conflict (id) do update set
      email = excluded.email,
      full_name = coalesce(excluded.full_name, public.users.full_name),
      last_name = coalesce(excluded.last_name, public.users.last_name);
  end if;
  return new;
end;
$$;

insert into public.tenant_memberships (user_id, tenant_id, role, status, is_default)
select
  u.id,
  u.tenant_id,
  coalesce(u.role, 'viewer'),
  'active',
  true
from public.users u
where u.tenant_id is not null
on conflict (user_id, tenant_id) do nothing;
