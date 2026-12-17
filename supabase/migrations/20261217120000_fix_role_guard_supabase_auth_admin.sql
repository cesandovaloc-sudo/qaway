CREATE OR REPLACE FUNCTION public.core_tenant_memberships_role_guard()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_uid uuid := (SELECT auth.uid());
  v_is_privileged boolean;
BEGIN
  v_is_privileged :=
    coalesce(auth.role(), '') = 'service_role'
    OR (v_uid IS NULL AND session_user IN ('postgres', 'supabase_admin', 'supabase_auth_admin'))
    OR coalesce(public.is_platform_admin(), false);

  IF v_is_privileged THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF NEW.role = 'admin' THEN
      RAISE EXCEPTION 'core_tenant_memberships: solo platform_admin o service_role puede asignar role=admin'
        USING ERRCODE = '42501';
    END IF;
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    IF NEW.role IS DISTINCT FROM OLD.role
       AND (NEW.role = 'admin' OR OLD.role = 'admin') THEN
      RAISE EXCEPTION 'core_tenant_memberships: solo platform_admin o service_role puede asignar o revocar role=admin'
        USING ERRCODE = '42501';
    END IF;
    RETURN NEW;
  END IF;

  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.acad_profiles_guard()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_uid uuid := (SELECT auth.uid());
  v_is_privileged boolean;
  v_is_tenant_admin_for_member boolean;
BEGIN
  v_is_privileged :=
    coalesce(auth.role(), '') = 'service_role'
    OR (v_uid IS NULL AND session_user IN ('postgres', 'supabase_admin', 'supabase_auth_admin'))
    OR coalesce(public.is_platform_admin(), false);

  v_is_tenant_admin_for_member :=
    coalesce(public.is_tenant_admin(), false)
    AND NEW.id IS DISTINCT FROM v_uid
    AND public.has_active_tenant_membership(NEW.id, public.get_auth_tenant_id());

  IF TG_OP = 'INSERT' THEN
    IF NEW.role IS DISTINCT FROM 'student'
       AND NOT v_is_privileged
       AND NOT v_is_tenant_admin_for_member THEN
      NEW.role := 'student';
    END IF;
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    IF NEW.role IS DISTINCT FROM OLD.role THEN
      IF NOT v_is_privileged AND (NEW.id = v_uid OR NOT v_is_tenant_admin_for_member) THEN
        RAISE EXCEPTION 'acad_profiles: no puedes cambiar tu propio rol ni roles fuera de tu tenant'
          USING ERRCODE = '42501';
      END IF;
    END IF;
    RETURN NEW;
  END IF;

  RETURN NEW;
END;
$function$;
