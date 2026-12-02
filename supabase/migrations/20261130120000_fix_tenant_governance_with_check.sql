-- ============================================================
-- FASE 1 · Autorización de empresa (corrección verificada 2026-11-30)
--
-- Falla verificada: las políticas de gestión de apps, roles de app e
-- invitaciones usaban USING (is_tenant_admin() ...) pero WITH CHECK solo
-- validaba tenant_id. En INSERT el USING NO aplica, así que cualquier
-- usuario de la empresa podía:
--   · crear/activar una suscripción de app,
--   · asignarse a sí mismo el rol de app 'admin',
--   · insertar invitaciones de usuarios.
--
-- Corrección:
--   · El WITH CHECK exige también is_tenant_admin().
--   · El rol de app solo puede asignarse a alguien que pertenece a la
--     empresa (membresía activa o users.tenant_id de respaldo).
--   · La plataforma conserva sus políticas propias
--     (tas_admin_all, uar_admin_all, invites_admin_all).
--
-- Modelo que NO cambia:
--   · Un usuario puede tener rol de app 'admin' y todas las capacidades
--     dentro de esa app si el admin de la empresa se lo asigna.
--   · Eso NO lo convierte en admin de la empresa: no contrata apps,
--     no gestiona la empresa y no ve otras empresas.
--   · La delegación de "gestionar usuarios" a un usuario no-admin se
--     implementará en la Fase 2 con una RPC controlada
--     (capacidad hub.gestionar_usuarios), sin abrir esta política.
--
-- Idempotente. No destructivo.
-- ============================================================

begin;

-- ─── Helper: ¿el usuario pertenece a la empresa activa del solicitante? ───
-- SECURITY DEFINER para no depender de RLS de tenant_memberships/users.
-- Solo responde sobre la empresa activa del solicitante (no permite espiar
-- la membresía de otras empresas).
create or replace function public.is_user_in_active_tenant(
  p_user_id uuid,
  p_tenant_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = public
as $function$
  select p_user_id is not null
     and p_tenant_id is not null
     and p_tenant_id = public.get_auth_tenant_id()
     and (
       exists (
         select 1
         from public.tenant_memberships tm
         where tm.user_id = p_user_id
           and tm.tenant_id = p_tenant_id
           and tm.status = 'active'
       )
       or exists (
         select 1
         from public.users u
         where u.id = p_user_id
           and u.tenant_id = p_tenant_id
       )
     );
$function$;

revoke all on function public.is_user_in_active_tenant(uuid, uuid) from public;
grant execute on function public.is_user_in_active_tenant(uuid, uuid) to authenticated;

-- ─── 1. Suscripciones de apps (contratación por empresa) ───
drop policy if exists "tas_tenant_admin_manage" on public.tenant_app_subscriptions;
create policy "tas_tenant_admin_manage" on public.tenant_app_subscriptions
  for all
  using (
    public.is_tenant_admin()
    and tenant_id = public.get_auth_tenant_id()
  )
  with check (
    public.is_tenant_admin()
    and tenant_id = public.get_auth_tenant_id()
  );

-- ─── 2. Roles de app (acceso + capacidades dentro de una app) ───
drop policy if exists "uar_tenant_admin_manage" on public.user_app_roles;
create policy "uar_tenant_admin_manage" on public.user_app_roles
  for all
  using (
    public.is_tenant_admin()
    and tenant_id = public.get_auth_tenant_id()
  )
  with check (
    public.is_tenant_admin()
    and tenant_id = public.get_auth_tenant_id()
    and public.is_user_in_active_tenant(user_app_roles.user_id, user_app_roles.tenant_id)
  );

-- ─── 3. Invitaciones (membresías nuevas) ───
drop policy if exists "invites_tenant_admin_manage" on public.user_invites;
create policy "invites_tenant_admin_manage" on public.user_invites
  for all
  using (
    public.is_tenant_admin()
    and tenant_id = public.get_auth_tenant_id()
  )
  with check (
    public.is_tenant_admin()
    and tenant_id = public.get_auth_tenant_id()
  );

-- ─── 4. Defensa en profundidad: el admin de empresa no mueve usuarios
--        fuera de su empresa desde la actualización de perfil. ───
drop policy if exists "users_tenant_admin_update" on public.users;
create policy "users_tenant_admin_update" on public.users
  for update
  using (
    public.is_tenant_admin()
    and tenant_id = public.get_auth_tenant_id()
  )
  with check (
    public.is_tenant_admin()
    and tenant_id = public.get_auth_tenant_id()
  );

commit;
