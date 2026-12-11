-- BORRADOR — no ejecutar directamente.
-- Academy multi-tenant, Fase 1: columnas, índices y predicados seguros.

BEGIN;

INSERT INTO public.app_catalog (slug, name)
VALUES ('academia', 'Academia')
ON CONFLICT (slug) DO NOTHING;

ALTER TABLE public.acad_categories
  ADD COLUMN IF NOT EXISTS tenant_id uuid REFERENCES public.tenants(id) ON DELETE SET NULL;

ALTER TABLE public.acad_payments
  ADD COLUMN IF NOT EXISTS tenant_id uuid REFERENCES public.tenants(id) ON DELETE SET NULL;

ALTER TABLE public.acad_certificates
  ADD COLUMN IF NOT EXISTS tenant_id uuid REFERENCES public.tenants(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_acad_categories_tenant ON public.acad_categories (tenant_id);
CREATE INDEX IF NOT EXISTS idx_acad_courses_tenant ON public.acad_courses (tenant_id);
CREATE INDEX IF NOT EXISTS idx_acad_enrollments_tenant ON public.acad_enrollments (tenant_id);
CREATE INDEX IF NOT EXISTS idx_acad_payments_tenant ON public.acad_payments (tenant_id);
CREATE INDEX IF NOT EXISTS idx_acad_certificates_tenant ON public.acad_certificates (tenant_id);

CREATE OR REPLACE FUNCTION public.acad_user_in_tenant(p_tenant_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT p_tenant_id IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.tenant_memberships tm
    WHERE tm.user_id = auth.uid()
      AND tm.tenant_id = p_tenant_id
      AND tm.status = 'active'
  );
$$;

CREATE OR REPLACE FUNCTION public.acad_is_tenant_manager(p_tenant_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT public.is_platform_admin()
      OR (p_tenant_id IS NOT NULL AND EXISTS (
        SELECT 1 FROM public.tenant_memberships tm
        WHERE tm.user_id = auth.uid()
          AND tm.tenant_id = p_tenant_id
          AND tm.status = 'active'
          AND tm.role = 'admin'
      ));
$$;

CREATE OR REPLACE FUNCTION public.acad_can_read_course(p_course_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.acad_courses c
    WHERE c.id = p_course_id
      AND ((c.status = 'published' AND c.tenant_id IS NULL)
        OR public.acad_user_in_tenant(c.tenant_id)
        OR c.instructor_id = auth.uid()
        OR public.acad_is_tenant_manager(c.tenant_id)
        OR public.acad_is_admin())
  );
$$;

CREATE OR REPLACE FUNCTION public.acad_can_manage_course(p_course_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.acad_courses c
    WHERE c.id = p_course_id
      AND (c.instructor_id = auth.uid()
        OR public.acad_is_tenant_manager(c.tenant_id)
        OR public.acad_is_admin())
  );
$$;

CREATE OR REPLACE FUNCTION public.acad_effective_role(p_tenant_id uuid DEFAULT NULL)
RETURNS text
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT CASE
    WHEN public.is_platform_admin() THEN 'admin'
    WHEN EXISTS (SELECT 1 FROM public.tenant_memberships tm WHERE tm.user_id = auth.uid() AND tm.tenant_id = p_tenant_id AND tm.status = 'active' AND tm.role = 'admin') THEN 'admin'
    WHEN EXISTS (SELECT 1 FROM public.user_app_roles uar JOIN public.app_catalog ac ON ac.id = uar.app_id WHERE uar.user_id = auth.uid() AND uar.tenant_id = p_tenant_id AND ac.slug = 'academia' AND uar.role = 'editor') THEN 'editor'
    WHEN EXISTS (SELECT 1 FROM public.user_app_roles uar JOIN public.app_catalog ac ON ac.id = uar.app_id WHERE uar.user_id = auth.uid() AND uar.tenant_id = p_tenant_id AND ac.slug = 'academia' AND uar.role = 'admin') THEN 'admin'
    ELSE COALESCE((SELECT ap.role FROM public.acad_profiles ap WHERE ap.id = auth.uid()), 'student')
  END;
$$;

-- Reemplaza la versión heredada sin cambiar su contrato ni su autorización:
-- el tenant siempre se deriva del curso, nunca del payload del cliente.
CREATE OR REPLACE FUNCTION public.acad_enroll_after_payment(
  p_course_id uuid,
  p_provider text DEFAULT 'manual',
  p_provider_id text DEFAULT NULL
)
RETURNS public.acad_enrollments
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_course public.acad_courses%rowtype;
  v_paid boolean := false;
  v_row public.acad_enrollments%rowtype;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'acad_enroll_after_payment: sesión requerida' USING errcode = '28000';
  END IF;

  SELECT * INTO v_course FROM public.acad_courses WHERE id = p_course_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'acad_enroll_after_payment: curso inexistente' USING errcode = 'P0002';
  END IF;

  IF NOT (coalesce(v_course.is_free, false) OR coalesce(v_course.price, 0) <= 0) THEN
    SELECT EXISTS (
      SELECT 1 FROM public.acad_payments p
      WHERE p.student_id = v_uid AND p.course_id = p_course_id
        AND p.status IN ('completed', 'approved')
        AND p.tenant_id IS NOT DISTINCT FROM v_course.tenant_id
    ) INTO v_paid;
    IF NOT v_paid THEN
      RAISE EXCEPTION 'acad_enroll_after_payment: se requiere un pago aprobado' USING errcode = '42501';
    END IF;
  END IF;

  INSERT INTO public.acad_enrollments (tenant_id, student_id, course_id, status)
  VALUES (v_course.tenant_id, v_uid, p_course_id, 'active')
  ON CONFLICT (student_id, course_id) DO UPDATE
    SET tenant_id = EXCLUDED.tenant_id, status = 'active'
  RETURNING * INTO v_row;
  RETURN v_row;
END;
$$;

-- Completa el tenant automáticamente en pagos creados por clientes o admins.
CREATE OR REPLACE FUNCTION public.acad_payments_guard()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE v_price numeric; v_tenant uuid;
BEGIN
  SELECT coalesce(c.price, 0), c.tenant_id INTO v_price, v_tenant
  FROM public.acad_courses c WHERE c.id = NEW.course_id;
  IF v_price IS NULL THEN
    RAISE EXCEPTION 'acad_payments: curso inexistente' USING errcode = 'P0002';
  END IF;
  IF coalesce(auth.role(), '') <> 'service_role'
     AND NEW.student_id <> auth.uid() AND NOT public.acad_is_admin() THEN
    RAISE EXCEPTION 'acad_payments: student_id no coincide con la sesión' USING errcode = '42501';
  END IF;
  NEW.tenant_id := v_tenant;
  IF coalesce(auth.role(), '') <> 'service_role' THEN
    NEW.status := 'pending'; NEW.amount := v_price; NEW.currency := 'PEN'; NEW.approved_by := NULL;
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

GRANT EXECUTE ON FUNCTION public.acad_user_in_tenant(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.acad_is_tenant_manager(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.acad_can_read_course(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.acad_can_manage_course(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.acad_effective_role(uuid) TO authenticated;

COMMIT;

-- [EJECUTADO Y VALIDADO en qrusdsqgygfolxfrafyd el 2026-12-11]
