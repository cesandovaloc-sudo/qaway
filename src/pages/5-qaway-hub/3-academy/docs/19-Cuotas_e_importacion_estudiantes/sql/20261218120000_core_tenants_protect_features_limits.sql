-- PENDIENTE DE APLICAR EN SUPABASE CENTRAL — 2026-12-18
-- Protege las cuotas por empresa dentro de core_tenants.features.limits.
-- Motivo: un tenant_admin puede editar core_tenants.features (onboarding, catálogo,
-- etc.), pero no debe poder cambiar su propio cupo de estudiantes (features.limits).
-- Solo platform_admin, service_role y postgres/supabase_admin pueden modificarlo.
-- Idempotente: CREATE OR REPLACE de la función existente + trigger ya creado.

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
  -- Cuotas por empresa: features.limits solo la cambia platform admin / service role
  IF (NEW.features -> 'limits') IS DISTINCT FROM (OLD.features -> 'limits') THEN
    RAISE EXCEPTION '42501: no autorizado a modificar límites o cuotas de la empresa' USING ERRCODE = '42501';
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

REVOKE ALL ON FUNCTION public.fn_core_tenants_protect_sensitive_cols() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.fn_core_tenants_protect_sensitive_cols() TO authenticated, service_role;
