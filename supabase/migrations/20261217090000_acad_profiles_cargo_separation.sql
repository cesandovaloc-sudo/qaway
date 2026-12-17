-- [EJECUTADO Y VALIDADO — 2026-12-17] en Supabase Central (qrusdsqgygfolxfrafyd)
-- Separación funcional de cargo (student | teacher | staff) respecto a role en public.acad_profiles

ALTER TABLE public.acad_profiles
  ADD COLUMN IF NOT EXISTS cargo text NOT NULL DEFAULT 'student';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'acad_profiles_cargo_check'
      AND conrelid = 'public.acad_profiles'::regclass
  ) THEN
    ALTER TABLE public.acad_profiles
      ADD CONSTRAINT acad_profiles_cargo_check
      CHECK (cargo IN ('student', 'teacher', 'staff'));
  END IF;
END $$;

UPDATE public.acad_profiles
SET cargo = CASE role
  WHEN 'teacher' THEN 'teacher'
  WHEN 'editor'  THEN 'staff'
  WHEN 'support' THEN 'staff'
  WHEN 'admin'   THEN 'staff'
  ELSE 'student'
END
WHERE cargo IS DISTINCT FROM (
  CASE role
    WHEN 'teacher' THEN 'teacher'
    WHEN 'editor'  THEN 'staff'
    WHEN 'support' THEN 'staff'
    WHEN 'admin'   THEN 'staff'
    ELSE 'student'
  END
);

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
    OR current_user IN ('postgres', 'supabase_admin')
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
    IF NEW.cargo IS DISTINCT FROM 'student'
       AND NOT v_is_privileged
       AND NOT v_is_tenant_admin_for_member THEN
      NEW.cargo := 'student';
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
    IF NEW.cargo IS DISTINCT FROM OLD.cargo THEN
      IF NOT v_is_privileged AND (NEW.id = v_uid OR NOT v_is_tenant_admin_for_member) THEN
        RAISE EXCEPTION 'acad_profiles: no puedes cambiar tu propio cargo ni cargos fuera de tu tenant'
          USING ERRCODE = '42501';
      END IF;
    END IF;
    RETURN NEW;
  END IF;

  RETURN NEW;
END;
$function$;

COMMENT ON COLUMN public.acad_profiles.cargo IS
  'Cargo funcional en Academy separado del rol de acceso/permisos: student (alumno), teacher (docente), staff (equipo operativo/administrativo).';

-- ROLLBACK MANUAL:
-- ALTER TABLE public.acad_profiles DROP CONSTRAINT IF EXISTS acad_profiles_cargo_check;
-- ALTER TABLE public.acad_profiles DROP COLUMN IF EXISTS cargo;
