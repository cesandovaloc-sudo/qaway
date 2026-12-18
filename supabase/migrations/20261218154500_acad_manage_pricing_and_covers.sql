-- Permiso delegado manage_pricing, proteccion de precios en acad_courses
-- y acceso de editores/docentes activos del tenant al bucket acad_covers.
-- Aplicada y validada en Supabase (qrusdsqgygfolxfrafyd) el 2026-12-18.

-- 1. Permiso delegado manage_pricing en acad_role_permissions (solo admin por defecto)
INSERT INTO public.acad_role_permissions (tenant_id, role, permission_key, enabled)
VALUES
  (NULL, 'admin', 'manage_pricing', true),
  (NULL, 'teacher', 'manage_pricing', false),
  (NULL, 'editor', 'manage_pricing', false),
  (NULL, 'support', 'manage_pricing', false),
  (NULL, 'student', 'manage_pricing', false)
ON CONFLICT (tenant_id, role, permission_key) DO NOTHING;

-- 2. Helper SECURITY DEFINER: verifica si el usuario actual puede gestionar precios de cursos en un tenant
CREATE OR REPLACE FUNCTION public.acad_can_manage_pricing(p_tenant_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_role text;
  v_enabled boolean;
BEGIN
  IF v_uid IS NULL THEN
    RETURN false;
  END IF;

  IF public.is_platform_admin() OR public.acad_is_admin() THEN
    RETURN true;
  END IF;

  IF p_tenant_id IS NOT NULL AND public.acad_is_tenant_admin(p_tenant_id) THEN
    RETURN true;
  END IF;

  SELECT m.role::text INTO v_role
  FROM public.core_tenant_memberships m
  WHERE m.user_id = v_uid
    AND m.status = 'active'
    AND (p_tenant_id IS NULL OR m.tenant_id = p_tenant_id)
  ORDER BY (m.tenant_id = p_tenant_id) DESC
  LIMIT 1;

  IF v_role IS NULL THEN
    SELECT ap.role::text INTO v_role
    FROM public.acad_profiles ap
    WHERE ap.id = v_uid
    LIMIT 1;
  END IF;

  IF v_role IS NULL THEN
    RETURN false;
  END IF;

  SELECT rp.enabled INTO v_enabled
  FROM public.acad_role_permissions rp
  WHERE rp.permission_key = 'manage_pricing'
    AND rp.role = v_role
    AND (rp.tenant_id = p_tenant_id OR rp.tenant_id IS NULL)
  ORDER BY (rp.tenant_id IS NOT NULL) DESC
  LIMIT 1;

  RETURN COALESCE(v_enabled, false);
END;
$$;

REVOKE ALL ON FUNCTION public.acad_can_manage_pricing(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.acad_can_manage_pricing(uuid) TO authenticated;

-- 3. Trigger BEFORE INSERT OR UPDATE en acad_courses para proteger price / is_free
CREATE OR REPLACE FUNCTION public.fn_acad_courses_protect_pricing()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF COALESCE(auth.role(), '') = 'service_role'
     OR session_user IN ('postgres', 'supabase_admin') THEN
    RETURN NEW;
  END IF;

  IF public.acad_can_manage_pricing(NEW.tenant_id) THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF COALESCE(NEW.price, 0) > 0 THEN
      RAISE EXCEPTION 'No tienes permiso para asignar precio a un curso. Requiere el permiso manage_pricing.'
        USING ERRCODE = '42501';
    END IF;
    RETURN NEW;
  END IF;

  IF NEW.price IS DISTINCT FROM OLD.price
     OR NEW.is_free IS DISTINCT FROM OLD.is_free THEN
    RAISE EXCEPTION 'No tienes permiso para modificar el precio o gratuidad de este curso. Requiere el permiso manage_pricing.'
      USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.fn_acad_courses_protect_pricing() FROM PUBLIC, anon;

DROP TRIGGER IF EXISTS trg_acad_courses_protect_pricing ON public.acad_courses;
CREATE TRIGGER trg_acad_courses_protect_pricing
  BEFORE INSERT OR UPDATE ON public.acad_courses
  FOR EACH ROW
  EXECUTE FUNCTION public.fn_acad_courses_protect_pricing();

-- 4. Permitir a editores/docentes activos del tenant subir/actualizar portadas en acad_covers (<tenant_id>/...)
DROP POLICY IF EXISTS acad_covers_auth_insert ON storage.objects;
CREATE POLICY acad_covers_auth_insert
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'acad_covers'::text
  AND (
    (SELECT public.is_platform_admin())
    OR (
      EXISTS (
        SELECT 1
        FROM public.core_tenant_memberships m
        WHERE m.user_id = (SELECT auth.uid())
          AND m.status = 'active'
          AND m.role IN ('admin', 'editor')
          AND (storage.foldername(name))[1] = m.tenant_id::text
      )
    )
  )
);

DROP POLICY IF EXISTS acad_covers_auth_update ON storage.objects;
CREATE POLICY acad_covers_auth_update
ON storage.objects
FOR UPDATE
TO authenticated
USING (
  bucket_id = 'acad_covers'::text
  AND (
    (SELECT public.is_platform_admin())
    OR owner = (SELECT auth.uid())
    OR (
      EXISTS (
        SELECT 1
        FROM public.core_tenant_memberships m
        WHERE m.user_id = (SELECT auth.uid())
          AND m.status = 'active'
          AND m.role IN ('admin', 'editor')
          AND (storage.foldername(name))[1] = m.tenant_id::text
      )
    )
  )
)
WITH CHECK (
  bucket_id = 'acad_covers'::text
  AND (
    (SELECT public.is_platform_admin())
    OR owner = (SELECT auth.uid())
    OR (
      EXISTS (
        SELECT 1
        FROM public.core_tenant_memberships m
        WHERE m.user_id = (SELECT auth.uid())
          AND m.status = 'active'
          AND m.role IN ('admin', 'editor')
          AND (storage.foldername(name))[1] = m.tenant_id::text
      )
    )
  )
);
