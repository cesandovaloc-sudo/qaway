-- [EJECUTADO Y VALIDADO — 2026-12-17] en Supabase Central (qrusdsqgygfolxfrafyd)
-- Opción C: acad_staff_members + corrección s.admin@qawaylab.com + backfill idempotente

-- 1. Crear tabla public.acad_staff_members
CREATE TABLE IF NOT EXISTS public.acad_staff_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  tenant_id uuid REFERENCES public.core_tenants(id) ON DELETE CASCADE,
  funcion text NOT NULL CHECK (funcion IN ('teacher', 'staff', 'support')),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_acad_staff_members_user_tenant_funcion UNIQUE NULLS NOT DISTINCT (user_id, tenant_id, funcion)
);

COMMENT ON TABLE public.acad_staff_members IS
  'Funciones operativas de staff en Academy (teacher, staff, support) por tenant (NULL = alcance plataforma/global).';

-- Índices
CREATE INDEX IF NOT EXISTS idx_acad_staff_members_user_id
  ON public.acad_staff_members (user_id);

CREATE INDEX IF NOT EXISTS idx_acad_staff_members_tenant_id
  ON public.acad_staff_members (tenant_id);

CREATE INDEX IF NOT EXISTS idx_acad_staff_members_active_tenant_funcion
  ON public.acad_staff_members (tenant_id, funcion)
  WHERE status = 'active';

-- Trigger updated_at
DROP TRIGGER IF EXISTS trg_acad_staff_members_updated ON public.acad_staff_members;
CREATE TRIGGER trg_acad_staff_members_updated
  BEFORE UPDATE ON public.acad_staff_members
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- Seguridad y RLS
REVOKE ALL ON TABLE public.acad_staff_members FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.acad_staff_members TO authenticated;

ALTER TABLE public.acad_staff_members ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS acad_staff_members_select ON public.acad_staff_members;
CREATE POLICY acad_staff_members_select
  ON public.acad_staff_members
  FOR SELECT
  TO authenticated
  USING (
    user_id = (SELECT auth.uid())
    OR tenant_id IN (
      SELECT tm.tenant_id
      FROM public.core_tenant_memberships tm
      WHERE tm.user_id = (SELECT auth.uid())
        AND tm.status = 'active'
    )
    OR EXISTS (
      SELECT 1
      FROM public.core_users cu
      WHERE cu.id = (SELECT auth.uid())
        AND cu.is_platform_admin = true
    )
  );

DROP POLICY IF EXISTS acad_staff_members_insert ON public.acad_staff_members;
CREATE POLICY acad_staff_members_insert
  ON public.acad_staff_members
  FOR INSERT
  TO authenticated
  WITH CHECK (
    tenant_id IN (
      SELECT tm.tenant_id
      FROM public.core_tenant_memberships tm
      WHERE tm.user_id = (SELECT auth.uid())
        AND tm.status = 'active'
        AND tm.role = 'admin'
    )
    OR EXISTS (
      SELECT 1
      FROM public.core_users cu
      WHERE cu.id = (SELECT auth.uid())
        AND cu.is_platform_admin = true
    )
  );

DROP POLICY IF EXISTS acad_staff_members_update ON public.acad_staff_members;
CREATE POLICY acad_staff_members_update
  ON public.acad_staff_members
  FOR UPDATE
  TO authenticated
  USING (
    tenant_id IN (
      SELECT tm.tenant_id
      FROM public.core_tenant_memberships tm
      WHERE tm.user_id = (SELECT auth.uid())
        AND tm.status = 'active'
        AND tm.role = 'admin'
    )
    OR EXISTS (
      SELECT 1
      FROM public.core_users cu
      WHERE cu.id = (SELECT auth.uid())
        AND cu.is_platform_admin = true
    )
  )
  WITH CHECK (
    tenant_id IN (
      SELECT tm.tenant_id
      FROM public.core_tenant_memberships tm
      WHERE tm.user_id = (SELECT auth.uid())
        AND tm.status = 'active'
        AND tm.role = 'admin'
    )
    OR EXISTS (
      SELECT 1
      FROM public.core_users cu
      WHERE cu.id = (SELECT auth.uid())
        AND cu.is_platform_admin = true
    )
  );

DROP POLICY IF EXISTS acad_staff_members_delete ON public.acad_staff_members;
CREATE POLICY acad_staff_members_delete
  ON public.acad_staff_members
  FOR DELETE
  TO authenticated
  USING (
    tenant_id IN (
      SELECT tm.tenant_id
      FROM public.core_tenant_memberships tm
      WHERE tm.user_id = (SELECT auth.uid())
        AND tm.status = 'active'
        AND tm.role = 'admin'
    )
    OR EXISTS (
      SELECT 1
      FROM public.core_users cu
      WHERE cu.id = (SELECT auth.uid())
        AND cu.is_platform_admin = true
    )
  );

-- 2. Corregir s.admin@qawaylab.com en acad_profiles
UPDATE public.acad_profiles
SET role = 'admin',
    cargo = 'staff'
WHERE id = 'e478979a-2c16-49a7-892c-4208b95b4031';

-- 3. Backfill idempotente hacia public.acad_staff_members
INSERT INTO public.acad_staff_members (user_id, tenant_id, funcion, status)
SELECT
  tm.user_id,
  tm.tenant_id,
  CASE
    WHEN tm.role = 'admin' THEN 'staff'
    WHEN tm.role = 'editor' THEN 'teacher'
  END AS funcion,
  CASE
    WHEN tm.status = 'active' THEN 'active'
    ELSE 'inactive'
  END AS status
FROM public.core_tenant_memberships tm
WHERE tm.role IN ('admin', 'editor')
ON CONFLICT (user_id, tenant_id, funcion) DO NOTHING;

INSERT INTO public.acad_staff_members (user_id, tenant_id, funcion, status)
SELECT DISTINCT
  c.instructor_id,
  c.tenant_id,
  'teacher' AS funcion,
  'active' AS status
FROM public.acad_courses c
WHERE c.instructor_id IS NOT NULL
ON CONFLICT (user_id, tenant_id, funcion) DO NOTHING;

INSERT INTO public.acad_staff_members (user_id, tenant_id, funcion, status)
SELECT
  ap.id AS user_id,
  COALESCE(tm.tenant_id, cu.tenant_id) AS tenant_id,
  CASE
    WHEN ap.cargo IN ('teacher', 'staff', 'support') THEN ap.cargo
    WHEN ap.role = 'teacher' THEN 'teacher'
    ELSE 'staff'
  END AS funcion,
  'active' AS status
FROM public.acad_profiles ap
LEFT JOIN public.core_users cu
  ON cu.id = ap.id
LEFT JOIN public.core_tenant_memberships tm
  ON tm.user_id = ap.id
  AND tm.status = 'active'
WHERE ap.role IN ('admin', 'teacher', 'staff', 'support')
   OR ap.cargo IN ('admin', 'teacher', 'staff', 'support')
ON CONFLICT (user_id, tenant_id, funcion) DO NOTHING;
