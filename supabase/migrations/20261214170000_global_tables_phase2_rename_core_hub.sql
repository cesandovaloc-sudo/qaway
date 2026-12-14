-- Migraci?n: Fase 2 Renombre controlado tablas globales (Opci?n A core_/hub_) + views compatibilidad
-- Fecha: 2026-12-14
-- Proyecto: qrusdsqgygfolxfrafyd (Qaway Lab Project)
-- Docs: docs/21-Auditoria_tablas_globales/2-Plan_de_accion.md
-- Regla: Opci?n A aprobada. core_* identidad/empresas/seguridad. hub_* clientes/cat?logo/suscripciones/notificaciones.
-- Compatibilidad: se crean VIEWs con nombres antiguos (security_invoker=true) para no romper apps activas.
-- NOTA: Renombrar conserva RLS, policies, triggers, constraints y grants de la tabla base.

BEGIN;

-- users -> core_users
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema='public' AND table_type='BASE TABLE' AND table_name='users'
  ) AND NOT EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema='public' AND table_type='BASE TABLE' AND table_name='core_users'
  ) THEN
    EXECUTE 'ALTER TABLE public.users RENAME TO core_users';
  END IF;
END $$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema='public' AND table_type='BASE TABLE' AND table_name='core_users'
  ) THEN
    EXECUTE 'CREATE OR REPLACE VIEW public.users WITH (security_invoker = true) AS SELECT * FROM public.core_users';
    EXECUTE 'COMMENT ON VIEW public.users IS ''Compatibilidad temporal (Fase 2): usar public.core_users.''';
  END IF;
END $$;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.users TO authenticated, service_role;
REVOKE ALL ON TABLE public.users FROM anon;

-- tenants -> core_tenants
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema='public' AND table_type='BASE TABLE' AND table_name='tenants'
  ) AND NOT EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema='public' AND table_type='BASE TABLE' AND table_name='core_tenants'
  ) THEN
    EXECUTE 'ALTER TABLE public.tenants RENAME TO core_tenants';
  END IF;
END $$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema='public' AND table_type='BASE TABLE' AND table_name='core_tenants'
  ) THEN
    EXECUTE 'CREATE OR REPLACE VIEW public.tenants WITH (security_invoker = true) AS SELECT * FROM public.core_tenants';
    EXECUTE 'COMMENT ON VIEW public.tenants IS ''Compatibilidad temporal (Fase 2): usar public.core_tenants.''';
  END IF;
END $$;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.tenants TO authenticated, service_role;
REVOKE ALL ON TABLE public.tenants FROM anon;

-- tenant_memberships -> core_tenant_memberships
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema='public' AND table_type='BASE TABLE' AND table_name='tenant_memberships'
  ) AND NOT EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema='public' AND table_type='BASE TABLE' AND table_name='core_tenant_memberships'
  ) THEN
    EXECUTE 'ALTER TABLE public.tenant_memberships RENAME TO core_tenant_memberships';
  END IF;
END $$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema='public' AND table_type='BASE TABLE' AND table_name='core_tenant_memberships'
  ) THEN
    EXECUTE 'CREATE OR REPLACE VIEW public.tenant_memberships WITH (security_invoker = true) AS SELECT * FROM public.core_tenant_memberships';
    EXECUTE 'COMMENT ON VIEW public.tenant_memberships IS ''Compatibilidad temporal (Fase 2): usar public.core_tenant_memberships.''';
  END IF;
END $$;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.tenant_memberships TO authenticated, service_role;
REVOKE ALL ON TABLE public.tenant_memberships FROM anon;

-- user_active_context -> core_user_active_context
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema='public' AND table_type='BASE TABLE' AND table_name='user_active_context'
  ) AND NOT EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema='public' AND table_type='BASE TABLE' AND table_name='core_user_active_context'
  ) THEN
    EXECUTE 'ALTER TABLE public.user_active_context RENAME TO core_user_active_context';
  END IF;
END $$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema='public' AND table_type='BASE TABLE' AND table_name='core_user_active_context'
  ) THEN
    EXECUTE 'CREATE OR REPLACE VIEW public.user_active_context WITH (security_invoker = true) AS SELECT * FROM public.core_user_active_context';
    EXECUTE 'COMMENT ON VIEW public.user_active_context IS ''Compatibilidad temporal (Fase 2): usar public.core_user_active_context.''';
  END IF;
END $$;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_active_context TO authenticated, service_role;
REVOKE ALL ON TABLE public.user_active_context FROM anon;

-- user_app_roles -> core_user_app_roles
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema='public' AND table_type='BASE TABLE' AND table_name='user_app_roles'
  ) AND NOT EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema='public' AND table_type='BASE TABLE' AND table_name='core_user_app_roles'
  ) THEN
    EXECUTE 'ALTER TABLE public.user_app_roles RENAME TO core_user_app_roles';
  END IF;
END $$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema='public' AND table_type='BASE TABLE' AND table_name='core_user_app_roles'
  ) THEN
    EXECUTE 'CREATE OR REPLACE VIEW public.user_app_roles WITH (security_invoker = true) AS SELECT * FROM public.core_user_app_roles';
    EXECUTE 'COMMENT ON VIEW public.user_app_roles IS ''Compatibilidad temporal (Fase 2): usar public.core_user_app_roles.''';
  END IF;
END $$;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_app_roles TO authenticated, service_role;
REVOKE ALL ON TABLE public.user_app_roles FROM anon;

-- user_invites -> core_user_invites
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema='public' AND table_type='BASE TABLE' AND table_name='user_invites'
  ) AND NOT EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema='public' AND table_type='BASE TABLE' AND table_name='core_user_invites'
  ) THEN
    EXECUTE 'ALTER TABLE public.user_invites RENAME TO core_user_invites';
  END IF;
END $$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema='public' AND table_type='BASE TABLE' AND table_name='core_user_invites'
  ) THEN
    EXECUTE 'CREATE OR REPLACE VIEW public.user_invites WITH (security_invoker = true) AS SELECT * FROM public.core_user_invites';
    EXECUTE 'COMMENT ON VIEW public.user_invites IS ''Compatibilidad temporal (Fase 2): usar public.core_user_invites.''';
  END IF;
END $$;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_invites TO authenticated, service_role;
REVOKE ALL ON TABLE public.user_invites FROM anon;

-- user_login_attempts -> core_user_login_attempts
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema='public' AND table_type='BASE TABLE' AND table_name='user_login_attempts'
  ) AND NOT EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema='public' AND table_type='BASE TABLE' AND table_name='core_user_login_attempts'
  ) THEN
    EXECUTE 'ALTER TABLE public.user_login_attempts RENAME TO core_user_login_attempts';
  END IF;
END $$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema='public' AND table_type='BASE TABLE' AND table_name='core_user_login_attempts'
  ) THEN
    EXECUTE 'CREATE OR REPLACE VIEW public.user_login_attempts WITH (security_invoker = true) AS SELECT * FROM public.core_user_login_attempts';
    EXECUTE 'COMMENT ON VIEW public.user_login_attempts IS ''Compatibilidad temporal (Fase 2): usar public.core_user_login_attempts.''';
  END IF;
END $$;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_login_attempts TO authenticated, service_role;
REVOKE ALL ON TABLE public.user_login_attempts FROM anon;

-- user_password_events -> core_user_password_events
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema='public' AND table_type='BASE TABLE' AND table_name='user_password_events'
  ) AND NOT EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema='public' AND table_type='BASE TABLE' AND table_name='core_user_password_events'
  ) THEN
    EXECUTE 'ALTER TABLE public.user_password_events RENAME TO core_user_password_events';
  END IF;
END $$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema='public' AND table_type='BASE TABLE' AND table_name='core_user_password_events'
  ) THEN
    EXECUTE 'CREATE OR REPLACE VIEW public.user_password_events WITH (security_invoker = true) AS SELECT * FROM public.core_user_password_events';
    EXECUTE 'COMMENT ON VIEW public.user_password_events IS ''Compatibilidad temporal (Fase 2): usar public.core_user_password_events.''';
  END IF;
END $$;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_password_events TO authenticated, service_role;
REVOKE ALL ON TABLE public.user_password_events FROM anon;

-- identity_tenant_creation_grants -> core_identity_tenant_creation_grants
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema='public' AND table_type='BASE TABLE' AND table_name='identity_tenant_creation_grants'
  ) AND NOT EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema='public' AND table_type='BASE TABLE' AND table_name='core_identity_tenant_creation_grants'
  ) THEN
    EXECUTE 'ALTER TABLE public.identity_tenant_creation_grants RENAME TO core_identity_tenant_creation_grants';
  END IF;
END $$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema='public' AND table_type='BASE TABLE' AND table_name='core_identity_tenant_creation_grants'
  ) THEN
    EXECUTE 'CREATE OR REPLACE VIEW public.identity_tenant_creation_grants WITH (security_invoker = true) AS SELECT * FROM public.core_identity_tenant_creation_grants';
    EXECUTE 'COMMENT ON VIEW public.identity_tenant_creation_grants IS ''Compatibilidad temporal (Fase 2): usar public.core_identity_tenant_creation_grants.''';
  END IF;
END $$;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.identity_tenant_creation_grants TO authenticated, service_role;
REVOKE ALL ON TABLE public.identity_tenant_creation_grants FROM anon;

-- shared_access_links -> core_shared_access_links
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema='public' AND table_type='BASE TABLE' AND table_name='shared_access_links'
  ) AND NOT EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema='public' AND table_type='BASE TABLE' AND table_name='core_shared_access_links'
  ) THEN
    EXECUTE 'ALTER TABLE public.shared_access_links RENAME TO core_shared_access_links';
  END IF;
END $$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema='public' AND table_type='BASE TABLE' AND table_name='core_shared_access_links'
  ) THEN
    EXECUTE 'CREATE OR REPLACE VIEW public.shared_access_links WITH (security_invoker = true) AS SELECT * FROM public.core_shared_access_links';
    EXECUTE 'COMMENT ON VIEW public.shared_access_links IS ''Compatibilidad temporal (Fase 2): usar public.core_shared_access_links.''';
  END IF;
END $$;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.shared_access_links TO authenticated, service_role;
REVOKE ALL ON TABLE public.shared_access_links FROM anon;

-- customers -> hub_customers
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema='public' AND table_type='BASE TABLE' AND table_name='customers'
  ) AND NOT EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema='public' AND table_type='BASE TABLE' AND table_name='hub_customers'
  ) THEN
    EXECUTE 'ALTER TABLE public.customers RENAME TO hub_customers';
  END IF;
END $$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema='public' AND table_type='BASE TABLE' AND table_name='hub_customers'
  ) THEN
    EXECUTE 'CREATE OR REPLACE VIEW public.customers WITH (security_invoker = true) AS SELECT * FROM public.hub_customers';
    EXECUTE 'COMMENT ON VIEW public.customers IS ''Compatibilidad temporal (Fase 2): usar public.hub_customers.''';
  END IF;
END $$;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.customers TO authenticated, service_role;
REVOKE ALL ON TABLE public.customers FROM anon;

-- app_catalog -> hub_app_catalog_c
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema='public' AND table_type='BASE TABLE' AND table_name='app_catalog'
  ) AND NOT EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema='public' AND table_type='BASE TABLE' AND table_name='hub_app_catalog_c'
  ) THEN
    EXECUTE 'ALTER TABLE public.app_catalog RENAME TO hub_app_catalog_c';
  END IF;
END $$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema='public' AND table_type='BASE TABLE' AND table_name='hub_app_catalog_c'
  ) THEN
    EXECUTE 'CREATE OR REPLACE VIEW public.app_catalog WITH (security_invoker = true) AS SELECT * FROM public.hub_app_catalog_c';
    EXECUTE 'COMMENT ON VIEW public.app_catalog IS ''Compatibilidad temporal (Fase 2): usar public.hub_app_catalog_c.''';
  END IF;
END $$;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.app_catalog TO anon, authenticated, service_role;

-- app_plan_features -> hub_app_plan_features_c
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema='public' AND table_type='BASE TABLE' AND table_name='app_plan_features'
  ) AND NOT EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema='public' AND table_type='BASE TABLE' AND table_name='hub_app_plan_features_c'
  ) THEN
    EXECUTE 'ALTER TABLE public.app_plan_features RENAME TO hub_app_plan_features_c';
  END IF;
END $$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema='public' AND table_type='BASE TABLE' AND table_name='hub_app_plan_features_c'
  ) THEN
    EXECUTE 'CREATE OR REPLACE VIEW public.app_plan_features WITH (security_invoker = true) AS SELECT * FROM public.hub_app_plan_features_c';
    EXECUTE 'COMMENT ON VIEW public.app_plan_features IS ''Compatibilidad temporal (Fase 2): usar public.hub_app_plan_features_c.''';
  END IF;
END $$;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.app_plan_features TO anon, authenticated, service_role;

-- app_plan_pricing -> hub_app_plan_pricing_c
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema='public' AND table_type='BASE TABLE' AND table_name='app_plan_pricing'
  ) AND NOT EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema='public' AND table_type='BASE TABLE' AND table_name='hub_app_plan_pricing_c'
  ) THEN
    EXECUTE 'ALTER TABLE public.app_plan_pricing RENAME TO hub_app_plan_pricing_c';
  END IF;
END $$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema='public' AND table_type='BASE TABLE' AND table_name='hub_app_plan_pricing_c'
  ) THEN
    EXECUTE 'CREATE OR REPLACE VIEW public.app_plan_pricing WITH (security_invoker = true) AS SELECT * FROM public.hub_app_plan_pricing_c';
    EXECUTE 'COMMENT ON VIEW public.app_plan_pricing IS ''Compatibilidad temporal (Fase 2): usar public.hub_app_plan_pricing_c.''';
  END IF;
END $$;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.app_plan_pricing TO anon, authenticated, service_role;

-- saas_addon_pricing -> hub_saas_addon_pricing_c
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema='public' AND table_type='BASE TABLE' AND table_name='saas_addon_pricing'
  ) AND NOT EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema='public' AND table_type='BASE TABLE' AND table_name='hub_saas_addon_pricing_c'
  ) THEN
    EXECUTE 'ALTER TABLE public.saas_addon_pricing RENAME TO hub_saas_addon_pricing_c';
  END IF;
END $$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema='public' AND table_type='BASE TABLE' AND table_name='hub_saas_addon_pricing_c'
  ) THEN
    EXECUTE 'CREATE OR REPLACE VIEW public.saas_addon_pricing WITH (security_invoker = true) AS SELECT * FROM public.hub_saas_addon_pricing_c';
    EXECUTE 'COMMENT ON VIEW public.saas_addon_pricing IS ''Compatibilidad temporal (Fase 2): usar public.hub_saas_addon_pricing_c.''';
  END IF;
END $$;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.saas_addon_pricing TO anon, authenticated, service_role;

-- saas_commercial_offers -> hub_saas_commercial_offers_c
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema='public' AND table_type='BASE TABLE' AND table_name='saas_commercial_offers'
  ) AND NOT EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema='public' AND table_type='BASE TABLE' AND table_name='hub_saas_commercial_offers_c'
  ) THEN
    EXECUTE 'ALTER TABLE public.saas_commercial_offers RENAME TO hub_saas_commercial_offers_c';
  END IF;
END $$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema='public' AND table_type='BASE TABLE' AND table_name='hub_saas_commercial_offers_c'
  ) THEN
    EXECUTE 'CREATE OR REPLACE VIEW public.saas_commercial_offers WITH (security_invoker = true) AS SELECT * FROM public.hub_saas_commercial_offers_c';
    EXECUTE 'COMMENT ON VIEW public.saas_commercial_offers IS ''Compatibilidad temporal (Fase 2): usar public.hub_saas_commercial_offers_c.''';
  END IF;
END $$;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.saas_commercial_offers TO anon, authenticated, service_role;

-- subscription_plans -> hub_subscription_plans_c
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema='public' AND table_type='BASE TABLE' AND table_name='subscription_plans'
  ) AND NOT EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema='public' AND table_type='BASE TABLE' AND table_name='hub_subscription_plans_c'
  ) THEN
    EXECUTE 'ALTER TABLE public.subscription_plans RENAME TO hub_subscription_plans_c';
  END IF;
END $$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema='public' AND table_type='BASE TABLE' AND table_name='hub_subscription_plans_c'
  ) THEN
    EXECUTE 'CREATE OR REPLACE VIEW public.subscription_plans WITH (security_invoker = true) AS SELECT * FROM public.hub_subscription_plans_c';
    EXECUTE 'COMMENT ON VIEW public.subscription_plans IS ''Compatibilidad temporal (Fase 2): usar public.hub_subscription_plans_c.''';
  END IF;
END $$;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.subscription_plans TO anon, authenticated, service_role;

-- subscription_plan_courses -> hub_subscription_plan_courses
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema='public' AND table_type='BASE TABLE' AND table_name='subscription_plan_courses'
  ) AND NOT EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema='public' AND table_type='BASE TABLE' AND table_name='hub_subscription_plan_courses'
  ) THEN
    EXECUTE 'ALTER TABLE public.subscription_plan_courses RENAME TO hub_subscription_plan_courses';
  END IF;
END $$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema='public' AND table_type='BASE TABLE' AND table_name='hub_subscription_plan_courses'
  ) THEN
    EXECUTE 'CREATE OR REPLACE VIEW public.subscription_plan_courses WITH (security_invoker = true) AS SELECT * FROM public.hub_subscription_plan_courses';
    EXECUTE 'COMMENT ON VIEW public.subscription_plan_courses IS ''Compatibilidad temporal (Fase 2): usar public.hub_subscription_plan_courses.''';
  END IF;
END $$;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.subscription_plan_courses TO anon, authenticated, service_role;

-- subscriptions -> hub_subscriptions
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema='public' AND table_type='BASE TABLE' AND table_name='subscriptions'
  ) AND NOT EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema='public' AND table_type='BASE TABLE' AND table_name='hub_subscriptions'
  ) THEN
    EXECUTE 'ALTER TABLE public.subscriptions RENAME TO hub_subscriptions';
  END IF;
END $$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema='public' AND table_type='BASE TABLE' AND table_name='hub_subscriptions'
  ) THEN
    EXECUTE 'CREATE OR REPLACE VIEW public.subscriptions WITH (security_invoker = true) AS SELECT * FROM public.hub_subscriptions';
    EXECUTE 'COMMENT ON VIEW public.subscriptions IS ''Compatibilidad temporal (Fase 2): usar public.hub_subscriptions.''';
  END IF;
END $$;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.subscriptions TO authenticated, service_role;
REVOKE ALL ON TABLE public.subscriptions FROM anon;

-- tenant_app_subscriptions -> hub_tenant_app_subscriptions
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema='public' AND table_type='BASE TABLE' AND table_name='tenant_app_subscriptions'
  ) AND NOT EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema='public' AND table_type='BASE TABLE' AND table_name='hub_tenant_app_subscriptions'
  ) THEN
    EXECUTE 'ALTER TABLE public.tenant_app_subscriptions RENAME TO hub_tenant_app_subscriptions';
  END IF;
END $$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema='public' AND table_type='BASE TABLE' AND table_name='hub_tenant_app_subscriptions'
  ) THEN
    EXECUTE 'CREATE OR REPLACE VIEW public.tenant_app_subscriptions WITH (security_invoker = true) AS SELECT * FROM public.hub_tenant_app_subscriptions';
    EXECUTE 'COMMENT ON VIEW public.tenant_app_subscriptions IS ''Compatibilidad temporal (Fase 2): usar public.hub_tenant_app_subscriptions.''';
  END IF;
END $$;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.tenant_app_subscriptions TO authenticated, service_role;
REVOKE ALL ON TABLE public.tenant_app_subscriptions FROM anon;

-- tenant_app_subscription_addons -> hub_tenant_app_subscription_addons
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema='public' AND table_type='BASE TABLE' AND table_name='tenant_app_subscription_addons'
  ) AND NOT EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema='public' AND table_type='BASE TABLE' AND table_name='hub_tenant_app_subscription_addons'
  ) THEN
    EXECUTE 'ALTER TABLE public.tenant_app_subscription_addons RENAME TO hub_tenant_app_subscription_addons';
  END IF;
END $$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema='public' AND table_type='BASE TABLE' AND table_name='hub_tenant_app_subscription_addons'
  ) THEN
    EXECUTE 'CREATE OR REPLACE VIEW public.tenant_app_subscription_addons WITH (security_invoker = true) AS SELECT * FROM public.hub_tenant_app_subscription_addons';
    EXECUTE 'COMMENT ON VIEW public.tenant_app_subscription_addons IS ''Compatibilidad temporal (Fase 2): usar public.hub_tenant_app_subscription_addons.''';
  END IF;
END $$;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.tenant_app_subscription_addons TO authenticated, service_role;
REVOKE ALL ON TABLE public.tenant_app_subscription_addons FROM anon;

COMMIT;
