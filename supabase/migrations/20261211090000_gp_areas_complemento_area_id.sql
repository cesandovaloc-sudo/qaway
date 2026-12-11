-- Migración: complemento gp_areas — area_id en user_invites, handle_new_user con area_id,
-- restricción única de gp_sede_miembros incluyendo area_id, RLS InitPlan en gp_sede_miembros.
-- Estado: PREPARADA (pendiente de ejecución en Supabase).
-- Ejecutar en Supabase SQL Editor y marcar [EJECUTADO Y VALIDADO] en docs.

-- ─── 1. area_id en user_invites ───
alter table public.user_invites
  add column if not exists area_id uuid references public.gp_areas(id) on delete set null;

create index if not exists user_invites_area_idx
  on public.user_invites (area_id);

-- ─── 2. Restricción única de gp_sede_miembros incluyendo area_id ───
drop index if exists public.gp_sede_miembros_sede_user_uniq;
create unique index if not exists gp_sede_miembros_sede_user_uniq
  on public.gp_sede_miembros (sede_id, user_id, area_id)
  nulls not distinct
  where user_id is not null;

-- ─── 3. RLS InitPlan en gp_sede_miembros (rendimiento) ───
drop policy if exists "gp_sede_miembros_plataforma_all" on public.gp_sede_miembros;
create policy "gp_sede_miembros_plataforma_all"
  on public.gp_sede_miembros for all to authenticated
  using ((select public.gp_is_platform_admin()))
  with check ((select public.gp_is_platform_admin()));

drop policy if exists "gp_sede_miembros_select_empresa" on public.gp_sede_miembros;
create policy "gp_sede_miembros_select_empresa"
  on public.gp_sede_miembros for select to authenticated
  using (
    (select public.gp_is_platform_admin())
    or (select public.gp_is_empresa_member(empresa_id))
  );

drop policy if exists "gp_sede_miembros_insert_empresa" on public.gp_sede_miembros;
create policy "gp_sede_miembros_insert_empresa"
  on public.gp_sede_miembros for insert to authenticated
  with check (
    (select public.gp_is_platform_admin())
    or (
      (select public.gp_empresa_has_role(empresa_id, array['admin'::text, 'editor'::text]))
      and exists (
        select 1 from public.gp_sedes s
        where s.id = sede_id
          and s.empresa_id = gp_sede_miembros.empresa_id
      )
    )
  );

drop policy if exists "gp_sede_miembros_update_empresa" on public.gp_sede_miembros;
create policy "gp_sede_miembros_update_empresa"
  on public.gp_sede_miembros for update to authenticated
  using (
    (select public.gp_is_platform_admin())
    or (select public.gp_empresa_has_role(empresa_id, array['admin'::text, 'editor'::text]))
  )
  with check (
    (select public.gp_is_platform_admin())
    or (
      (select public.gp_empresa_has_role(empresa_id, array['admin'::text, 'editor'::text]))
      and exists (
        select 1 from public.gp_sedes s
        where s.id = sede_id
          and s.empresa_id = gp_sede_miembros.empresa_id
      )
    )
  );

drop policy if exists "gp_sede_miembros_delete_empresa" on public.gp_sede_miembros;
create policy "gp_sede_miembros_delete_empresa"
  on public.gp_sede_miembros for delete to authenticated
  using (
    (select public.gp_is_platform_admin())
    or (select public.gp_empresa_has_role(empresa_id, array['admin'::text, 'editor'::text]))
  );

-- ─── 4. handle_new_user: persistir area_id desde user_invites ───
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