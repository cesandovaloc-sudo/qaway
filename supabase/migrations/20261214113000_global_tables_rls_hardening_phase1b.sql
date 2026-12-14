-- Migración: Fase 1b Hardening RLS en tablas globales (pendientes de Fase 1)
-- Fecha: 2026-12-14
-- Docs: docs/21-Auditoria_tablas_globales/
-- Objetivo: cerrar deuda de Fase 1 (policies {public}/ALL pendientes + normalización catálogos públicos)
-- NOTA: Ejecutar en Supabase SQL Editor. Revisar antes si hay policies con nombres distintos en producción.

BEGIN;

-- ---------------------------------------------------------------------------
-- A) user_app_roles (privada)
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "uar_admin_all" ON public.user_app_roles;
DROP POLICY IF EXISTS "uar_own_read" ON public.user_app_roles;
DROP POLICY IF EXISTS "uar_tenant_admin_manage" ON public.user_app_roles;

CREATE POLICY "uar_admin_select" ON public.user_app_roles
  FOR SELECT TO authenticated
  USING (public.is_admin());

CREATE POLICY "uar_admin_insert" ON public.user_app_roles
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY "uar_admin_update" ON public.user_app_roles
  FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "uar_admin_delete" ON public.user_app_roles
  FOR DELETE TO authenticated
  USING (public.is_admin());

CREATE POLICY "uar_own_read" ON public.user_app_roles
  FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()));

CREATE POLICY "uar_tenant_admin_select" ON public.user_app_roles
  FOR SELECT TO authenticated
  USING (public.is_tenant_admin() AND tenant_id = public.get_auth_tenant_id());

CREATE POLICY "uar_tenant_admin_insert" ON public.user_app_roles
  FOR INSERT TO authenticated
  WITH CHECK (
    public.is_tenant_admin()
    AND tenant_id = public.get_auth_tenant_id()
    AND public.has_active_tenant_membership(user_app_roles.user_id, user_app_roles.tenant_id)
  );

CREATE POLICY "uar_tenant_admin_update" ON public.user_app_roles
  FOR UPDATE TO authenticated
  USING (public.is_tenant_admin() AND tenant_id = public.get_auth_tenant_id())
  WITH CHECK (
    public.is_tenant_admin()
    AND tenant_id = public.get_auth_tenant_id()
    AND public.has_active_tenant_membership(user_app_roles.user_id, user_app_roles.tenant_id)
  );

CREATE POLICY "uar_tenant_admin_delete" ON public.user_app_roles
  FOR DELETE TO authenticated
  USING (public.is_tenant_admin() AND tenant_id = public.get_auth_tenant_id());

-- ---------------------------------------------------------------------------
-- B) user_invites (privada)
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "invites_admin_all" ON public.user_invites;
DROP POLICY IF EXISTS "invites_tenant_read" ON public.user_invites;
DROP POLICY IF EXISTS "invites_tenant_admin_manage" ON public.user_invites;

CREATE POLICY "invites_admin_select" ON public.user_invites
  FOR SELECT TO authenticated
  USING (public.is_admin());

CREATE POLICY "invites_admin_insert" ON public.user_invites
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY "invites_admin_update" ON public.user_invites
  FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "invites_admin_delete" ON public.user_invites
  FOR DELETE TO authenticated
  USING (public.is_admin());

CREATE POLICY "invites_tenant_read" ON public.user_invites
  FOR SELECT TO authenticated
  USING (tenant_id = public.get_auth_tenant_id());

CREATE POLICY "invites_tenant_admin_insert" ON public.user_invites
  FOR INSERT TO authenticated
  WITH CHECK (public.is_tenant_admin() AND tenant_id = public.get_auth_tenant_id());

CREATE POLICY "invites_tenant_admin_update" ON public.user_invites
  FOR UPDATE TO authenticated
  USING (public.is_tenant_admin() AND tenant_id = public.get_auth_tenant_id())
  WITH CHECK (public.is_tenant_admin() AND tenant_id = public.get_auth_tenant_id());

CREATE POLICY "invites_tenant_admin_delete" ON public.user_invites
  FOR DELETE TO authenticated
  USING (public.is_tenant_admin() AND tenant_id = public.get_auth_tenant_id());

-- ---------------------------------------------------------------------------
-- C) identity_tenant_creation_grants (privada)
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "identity_tenant_creation_grants_select" ON public.identity_tenant_creation_grants;
DROP POLICY IF EXISTS "identity_tenant_creation_grants_admin_manage" ON public.identity_tenant_creation_grants;

CREATE POLICY "identity_tenant_creation_grants_select" ON public.identity_tenant_creation_grants
  FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()) OR public.is_platform_admin());

CREATE POLICY "identity_tenant_creation_grants_admin_insert" ON public.identity_tenant_creation_grants
  FOR INSERT TO authenticated
  WITH CHECK (public.is_platform_admin());

CREATE POLICY "identity_tenant_creation_grants_admin_update" ON public.identity_tenant_creation_grants
  FOR UPDATE TO authenticated
  USING (public.is_platform_admin())
  WITH CHECK (public.is_platform_admin());

CREATE POLICY "identity_tenant_creation_grants_admin_delete" ON public.identity_tenant_creation_grants
  FOR DELETE TO authenticated
  USING (public.is_platform_admin());

-- ---------------------------------------------------------------------------
-- D) tenant_app_subscription_addons (privada)
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "tas_addons_tenant_read" ON public.tenant_app_subscription_addons;
DROP POLICY IF EXISTS "tas_addons_admin_all" ON public.tenant_app_subscription_addons;

CREATE POLICY "tas_addons_tenant_read" ON public.tenant_app_subscription_addons
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.tenant_app_subscriptions tas
      WHERE tas.id = subscription_id
        AND tas.tenant_id = public.get_auth_tenant_id()
    )
  );

CREATE POLICY "tas_addons_admin_select" ON public.tenant_app_subscription_addons
  FOR SELECT TO authenticated
  USING (public.is_admin());

CREATE POLICY "tas_addons_admin_insert" ON public.tenant_app_subscription_addons
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY "tas_addons_admin_update" ON public.tenant_app_subscription_addons
  FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "tas_addons_admin_delete" ON public.tenant_app_subscription_addons
  FOR DELETE TO authenticated
  USING (public.is_admin());

-- ---------------------------------------------------------------------------
-- E) subscriptions (privada, lectura propia)
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "Users Read Own Subscriptions" ON public.subscriptions;

CREATE POLICY "subscriptions_select_own" ON public.subscriptions
  FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------------------
-- F) Catálogos públicos (lectura intencional) — normalizar rol explícito
--    Mantiene USING(true)/condición pública pero con TO explícito.
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "app_catalog_read" ON public.app_catalog;
CREATE POLICY "app_catalog_read" ON public.app_catalog
  FOR SELECT TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "app_plan_features_read" ON public.app_plan_features;
CREATE POLICY "app_plan_features_read" ON public.app_plan_features
  FOR SELECT TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Plan Courses Public Read" ON public.subscription_plan_courses;
CREATE POLICY "subscription_plan_courses_public_read" ON public.subscription_plan_courses
  FOR SELECT TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Plans Public Read Active" ON public.subscription_plans;
CREATE POLICY "subscription_plans_public_read_active" ON public.subscription_plans
  FOR SELECT TO anon, authenticated
  USING (status = 'active');

COMMIT;
