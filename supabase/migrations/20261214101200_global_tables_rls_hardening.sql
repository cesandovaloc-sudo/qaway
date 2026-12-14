-- Migración: Fase 1 Hardening RLS en tablas globales de plataforma
-- Fecha: 2026-12-14
-- Docs: docs/21-Auditoria_tablas_globales/

BEGIN;

-- 1. Revocar acceso anon en tablas globales privadas
REVOKE ALL ON TABLE
  public.users,
  public.tenants,
  public.tenant_memberships,
  public.user_active_context,
  public.user_app_roles,
  public.user_invites,
  public.user_login_attempts,
  public.user_password_events,
  public.identity_tenant_creation_grants,
  public.shared_access_links,
  public.subscriptions,
  public.tenant_app_subscriptions,
  public.tenant_app_subscription_addons
FROM anon;

-- 2. tenants: eliminar exposición anon y corregir tautología en tenants_self_update
DROP POLICY IF EXISTS "tenants_public_read_active" ON public.tenants;
DROP POLICY IF EXISTS "tenants_select_scope" ON public.tenants;
DROP POLICY IF EXISTS "tenants_insert_admin" ON public.tenants;
DROP POLICY IF EXISTS "tenants_update_admin" ON public.tenants;
DROP POLICY IF EXISTS "tenants_self_update" ON public.tenants;
DROP POLICY IF EXISTS "tenants_delete_admin" ON public.tenants;

CREATE POLICY "tenants_select_scope"
  ON public.tenants FOR SELECT
  TO authenticated
  USING (is_admin() OR id = get_auth_tenant_id());

CREATE POLICY "tenants_insert_admin"
  ON public.tenants FOR INSERT
  TO authenticated
  WITH CHECK (is_admin());

CREATE POLICY "tenants_update_admin"
  ON public.tenants FOR UPDATE
  TO authenticated
  USING (is_admin())
  WITH CHECK (is_admin());

CREATE POLICY "tenants_self_update"
  ON public.tenants FOR UPDATE
  TO authenticated
  USING (is_tenant_admin() AND id = get_auth_tenant_id())
  WITH CHECK (is_tenant_admin() AND id = get_auth_tenant_id());

CREATE POLICY "tenants_delete_admin"
  ON public.tenants FOR DELETE
  TO authenticated
  USING (is_admin());

-- 3. users: mover políticas a TO authenticated con (select auth.uid())
DROP POLICY IF EXISTS "users_select_own_or_admin" ON public.users;
DROP POLICY IF EXISTS "users_insert_own" ON public.users;
DROP POLICY IF EXISTS "users_update_own_or_admin" ON public.users;
DROP POLICY IF EXISTS "users_tenant_admin_update" ON public.users;
DROP POLICY IF EXISTS "users_delete_admin" ON public.users;

CREATE POLICY "users_select_own_or_admin"
  ON public.users FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = id OR is_admin());

CREATE POLICY "users_insert_own"
  ON public.users FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = id AND role = 'viewer'::text);

CREATE POLICY "users_update_own_or_admin"
  ON public.users FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = id OR is_admin())
  WITH CHECK ((select auth.uid()) = id OR is_admin());

CREATE POLICY "users_tenant_admin_update"
  ON public.users FOR UPDATE
  TO authenticated
  USING (is_tenant_admin() AND tenant_id = get_auth_tenant_id())
  WITH CHECK (tenant_id = get_auth_tenant_id());

CREATE POLICY "users_delete_admin"
  ON public.users FOR DELETE
  TO authenticated
  USING (is_admin());

-- 4. shared_access_links: separar ALL en políticas por operación TO authenticated
DROP POLICY IF EXISTS "shared_access_links_tenant_all" ON public.shared_access_links;

CREATE POLICY "shared_access_links_auth_select"
  ON public.shared_access_links FOR SELECT
  TO authenticated
  USING (is_admin() OR tenant_id = get_auth_tenant_id());

CREATE POLICY "shared_access_links_auth_insert"
  ON public.shared_access_links FOR INSERT
  TO authenticated
  WITH CHECK (is_admin() OR tenant_id = get_auth_tenant_id());

CREATE POLICY "shared_access_links_auth_update"
  ON public.shared_access_links FOR UPDATE
  TO authenticated
  USING (is_admin() OR tenant_id = get_auth_tenant_id())
  WITH CHECK (is_admin() OR tenant_id = get_auth_tenant_id());

CREATE POLICY "shared_access_links_auth_delete"
  ON public.shared_access_links FOR DELETE
  TO authenticated
  USING (is_admin() OR tenant_id = get_auth_tenant_id());

-- 5. user_active_context: separar ALL en políticas por operación TO authenticated
DROP POLICY IF EXISTS "user_active_context_manage_own" ON public.user_active_context;
DROP POLICY IF EXISTS "user_active_context_select_own" ON public.user_active_context;

CREATE POLICY "user_active_context_auth_select"
  ON public.user_active_context FOR SELECT
  TO authenticated
  USING (user_id = (select auth.uid()) OR is_platform_admin());

CREATE POLICY "user_active_context_auth_insert"
  ON public.user_active_context FOR INSERT
  TO authenticated
  WITH CHECK (is_platform_admin() OR (user_id = (select auth.uid()) AND has_active_tenant_membership(user_id, active_tenant_id)));

CREATE POLICY "user_active_context_auth_update"
  ON public.user_active_context FOR UPDATE
  TO authenticated
  USING (user_id = (select auth.uid()) OR is_platform_admin())
  WITH CHECK (is_platform_admin() OR (user_id = (select auth.uid()) AND has_active_tenant_membership(user_id, active_tenant_id)));

CREATE POLICY "user_active_context_auth_delete"
  ON public.user_active_context FOR DELETE
  TO authenticated
  USING (user_id = (select auth.uid()) OR is_platform_admin());

COMMIT;
