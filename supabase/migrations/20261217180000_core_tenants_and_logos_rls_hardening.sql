-- [EJECUTADO Y VALIDADO — 2026-12-17]
-- Endurecimiento de core_tenants (columnas sensibles) y storage.objects (logos/).
-- Objetivo: un tenant_admin solo puede editar name, legal_name, branding, content, features
-- y transicionar status draft -> active. El resto (slug, subdomain, custom_domain, payment_settings,
-- ai_settings, agent_config, deleted_at, status arbitrario) queda reservado a platform admin / service role.
-- Storage logos/: solo platform admin o tenant admin sobre ruta logos/<tenant_id>.webp o logos/<tenant_id>/%.

-- ============================================================
-- 1. Trigger BEFORE UPDATE en core_tenants
-- ============================================================

CREATE OR REPLACE FUNCTION public.fn_core_tenants_protect_sensitive_cols()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO public, pg_temp
AS $function$
BEGIN
  -- Bypass: platform admin, service role, propietarios de BD (migraciones/edge functions)
  IF public.is_platform_admin() THEN
    RETURN NEW;
  END IF;
  IF coalesce(auth.role(), '') = 'service_role' THEN
    RETURN NEW;
  END IF;
  IF session_user IN ('postgres', 'supabase_admin') THEN
    RETURN NEW;
  END IF;

  -- Cualquier otro rol: solo columnas seguras editables
  IF NEW.id IS DISTINCT FROM OLD.id THEN
    RAISE EXCEPTION '42501: no autorizado a modificar id' USING ERRCODE = '42501';
  END IF;
  IF NEW.client_code IS DISTINCT FROM OLD.client_code THEN
    RAISE EXCEPTION '42501: no autorizado a modificar client_code' USING ERRCODE = '42501';
  END IF;
  IF NEW.slug IS DISTINCT FROM OLD.slug THEN
    RAISE EXCEPTION '42501: no autorizado a modificar slug' USING ERRCODE = '42501';
  END IF;
  IF NEW.subdomain IS DISTINCT FROM OLD.subdomain THEN
    RAISE EXCEPTION '42501: no autorizado a modificar subdomain' USING ERRCODE = '42501';
  END IF;
  IF NEW.custom_domain IS DISTINCT FROM OLD.custom_domain THEN
    RAISE EXCEPTION '42501: no autorizado a modificar custom_domain' USING ERRCODE = '42501';
  END IF;
  IF NEW.payment_settings IS DISTINCT FROM OLD.payment_settings THEN
    RAISE EXCEPTION '42501: no autorizado a modificar payment_settings' USING ERRCODE = '42501';
  END IF;
  IF NEW.ai_settings IS DISTINCT FROM OLD.ai_settings THEN
    RAISE EXCEPTION '42501: no autorizado a modificar ai_settings' USING ERRCODE = '42501';
  END IF;
  IF NEW.agent_config IS DISTINCT FROM OLD.agent_config THEN
    RAISE EXCEPTION '42501: no autorizado a modificar agent_config' USING ERRCODE = '42501';
  END IF;
  IF NEW.deleted_at IS DISTINCT FROM OLD.deleted_at THEN
    RAISE EXCEPTION '42501: no autorizado a modificar deleted_at' USING ERRCODE = '42501';
  END IF;
  IF NEW.created_at IS DISTINCT FROM OLD.created_at THEN
    RAISE EXCEPTION '42501: no autorizado a modificar created_at' USING ERRCODE = '42501';
  END IF;
  -- status: solo transicion draft -> active
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    IF NOT (OLD.status = 'draft' AND NEW.status = 'active') THEN
      RAISE EXCEPTION '42501: no autorizado a cambiar status (solo draft -> active)' USING ERRCODE = '42501';
    END IF;
  END IF;

  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS trg_core_tenants_protect_sensitive_cols ON public.core_tenants;
CREATE TRIGGER trg_core_tenants_protect_sensitive_cols
  BEFORE UPDATE ON public.core_tenants
  FOR EACH ROW
  EXECUTE FUNCTION public.fn_core_tenants_protect_sensitive_cols();

REVOKE ALL ON FUNCTION public.fn_core_tenants_protect_sensitive_cols() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.fn_core_tenants_protect_sensitive_cols() TO authenticated, service_role;

-- ============================================================
-- 2. Storage policies: bucket 'resources', carpeta logos/
-- ============================================================

DROP POLICY IF EXISTS resources_auth_insert_logos ON storage.objects;
CREATE POLICY resources_auth_insert_logos ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'resources'
    AND (storage.foldername(name))[1] = 'logos'
    AND (
      public.is_platform_admin()
      OR (
        public.is_tenant_admin()
        AND (
          name = ('logos/' || public.get_auth_tenant_id()::text || '.webp')
          OR name LIKE ('logos/' || public.get_auth_tenant_id()::text || '/%')
        )
      )
    )
  );

DROP POLICY IF EXISTS resources_auth_update_logos ON storage.objects;
CREATE POLICY resources_auth_update_logos ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id = 'resources'
    AND (storage.foldername(name))[1] = 'logos'
    AND (
      public.is_platform_admin()
      OR (
        public.is_tenant_admin()
        AND (
          name = ('logos/' || public.get_auth_tenant_id()::text || '.webp')
          OR name LIKE ('logos/' || public.get_auth_tenant_id()::text || '/%')
        )
      )
    )
  )
  WITH CHECK (
    bucket_id = 'resources'
    AND (storage.foldername(name))[1] = 'logos'
    AND (
      public.is_platform_admin()
      OR (
        public.is_tenant_admin()
        AND (
          name = ('logos/' || public.get_auth_tenant_id()::text || '.webp')
          OR name LIKE ('logos/' || public.get_auth_tenant_id()::text || '/%')
        )
      )
    )
  );

DROP POLICY IF EXISTS resources_auth_delete_logos ON storage.objects;
CREATE POLICY resources_auth_delete_logos ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'resources'
    AND (storage.foldername(name))[1] = 'logos'
    AND (
      public.is_platform_admin()
      OR (
        public.is_tenant_admin()
        AND (
          name = ('logos/' || public.get_auth_tenant_id()::text || '.webp')
          OR name LIKE ('logos/' || public.get_auth_tenant_id()::text || '/%')
        )
      )
    )
  );

-- ============================================================
-- 3. Pendiente para siguiente migracion (no incluido aqui):
--    - acad_covers_auth_insert/update (solo bucket_id)
--    - acad_resources_auth_select (solo bucket_id) y scoping por tenant en insert
--    - products_authenticated_insert (sin filtro de tenant/rol)
-- ============================================================
