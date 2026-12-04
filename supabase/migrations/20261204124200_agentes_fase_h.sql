-- =============================================================================
-- PROPUESTA SQL — FASE H (2-Agentes) — BORRADOR SIN EJECUTAR
-- Cumple docs/13-Estandar_creacion_apps_hub §5.3:
--   - Prefijo único ag_
--   - Catálogos _c (ag_roles_c, ag_tonos_c)
--   - Columnas estándar: empresa_id, created_at, updated_at, created_by,
--     updated_by, is_deleted, metadata
--   - Trigger updated_at + índices UNIQUE parciales
--   - RLS estricto TO authenticated + REVOKE ALL FROM anon
-- =============================================================================

-- 0. Función trigger estándar para updated_at
CREATE OR REPLACE FUNCTION public.ag_set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

-- 1. Catálogos cerrados (_c)
CREATE TABLE IF NOT EXISTS public.ag_roles_c (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  codigo text NOT NULL,
  nombre text NOT NULL,
  descripcion text NOT NULL DEFAULT '',
  orden integer NOT NULL DEFAULT 0,
  activo boolean NOT NULL DEFAULT true,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_ag_roles_c_codigo UNIQUE (codigo)
);

CREATE TABLE IF NOT EXISTS public.ag_tonos_c (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  codigo text NOT NULL,
  nombre text NOT NULL,
  descripcion text NOT NULL DEFAULT '',
  orden integer NOT NULL DEFAULT 0,
  activo boolean NOT NULL DEFAULT true,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_ag_tonos_c_codigo UNIQUE (codigo)
);

-- Seeds idempotentes de catálogos
INSERT INTO public.ag_roles_c (codigo, nombre, orden) VALUES
  ('consultoria_ventas', 'Consultoría y Ventas', 1),
  ('soporte_tecnico', 'Soporte Técnico', 2),
  ('agendamiento_citas', 'Agendamiento de Citas', 3),
  ('calificacion_leads', 'Calificación de Leads', 4),
  ('atencion_general', 'Atención General', 5)
ON CONFLICT (codigo) DO NOTHING;

INSERT INTO public.ag_tonos_c (codigo, nombre, orden) VALUES
  ('ejecutivo_formal', 'Ejecutivo Formal', 1),
  ('cercano_empatico', 'Cercano y Empático', 2),
  ('dinamico_innovador', 'Dinámico Innovador', 3),
  ('clinico_profesional', 'Clínico Profesional', 4)
ON CONFLICT (codigo) DO NOTHING;

-- 2. Tabla maestra operativa de agentes por empresa (ag_agentes)
CREATE TABLE IF NOT EXISTS public.ag_agentes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  slug text NOT NULL,
  nombre_agente text NOT NULL,
  rol_codigo text NOT NULL REFERENCES public.ag_roles_c(codigo),
  tono_codigo text NOT NULL REFERENCES public.ag_tonos_c(codigo),
  estado text NOT NULL DEFAULT 'borrador' CHECK (estado IN ('borrador', 'publicado', 'pausado')),
  config jsonb NOT NULL DEFAULT '{}'::jsonb,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_deleted boolean NOT NULL DEFAULT false,
  created_by uuid REFERENCES auth.users(id),
  updated_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_ag_agentes_empresa_slug_active
  ON public.ag_agentes (empresa_id, slug)
  WHERE is_deleted = false;

CREATE INDEX IF NOT EXISTS idx_ag_agentes_empresa_id
  ON public.ag_agentes (empresa_id)
  WHERE is_deleted = false;

DROP TRIGGER IF EXISTS trg_ag_agentes_updated_at ON public.ag_agentes;
CREATE TRIGGER trg_ag_agentes_updated_at
  BEFORE UPDATE ON public.ag_agentes
  FOR EACH ROW EXECUTE FUNCTION public.ag_set_updated_at();

-- 3. Seguridad RLS estricta + cero acceso anon
ALTER TABLE public.ag_roles_c ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ag_tonos_c ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ag_agentes ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.ag_roles_c FROM anon;
REVOKE ALL ON public.ag_tonos_c FROM anon;
REVOKE ALL ON public.ag_agentes FROM anon;

GRANT SELECT ON public.ag_roles_c TO authenticated;
GRANT SELECT ON public.ag_tonos_c TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ag_agentes TO authenticated;

-- Catálogos: solo lectura de activos para authenticated
DROP POLICY IF EXISTS ag_roles_c_select_auth ON public.ag_roles_c;
CREATE POLICY ag_roles_c_select_auth ON public.ag_roles_c
  FOR SELECT TO authenticated
  USING (activo = true);

DROP POLICY IF EXISTS ag_tonos_c_select_auth ON public.ag_tonos_c;
CREATE POLICY ag_tonos_c_select_auth ON public.ag_tonos_c
  FOR SELECT TO authenticated
  USING (activo = true);

-- Operativa: aislamiento estricto por empresa_id (tenant_memberships)
DROP POLICY IF EXISTS ag_agentes_select_auth ON public.ag_agentes;
CREATE POLICY ag_agentes_select_auth ON public.ag_agentes
  FOR SELECT TO authenticated
  USING (
    is_deleted = false
    AND EXISTS (
      SELECT 1 FROM public.tenant_memberships tm
      WHERE tm.tenant_id = ag_agentes.empresa_id
        AND tm.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS ag_agentes_insert_auth ON public.ag_agentes;
CREATE POLICY ag_agentes_insert_auth ON public.ag_agentes
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.tenant_memberships tm
      WHERE tm.tenant_id = ag_agentes.empresa_id
        AND tm.user_id = auth.uid()
        AND tm.role IN ('admin', 'owner', 'editor')
    )
  );

DROP POLICY IF EXISTS ag_agentes_update_auth ON public.ag_agentes;
CREATE POLICY ag_agentes_update_auth ON public.ag_agentes
  FOR UPDATE TO authenticated
  USING (
    is_deleted = false
    AND EXISTS (
      SELECT 1 FROM public.tenant_memberships tm
      WHERE tm.tenant_id = ag_agentes.empresa_id
        AND tm.user_id = auth.uid()
        AND tm.role IN ('admin', 'owner', 'editor')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.tenant_memberships tm
      WHERE tm.tenant_id = ag_agentes.empresa_id
        AND tm.user_id = auth.uid()
        AND tm.role IN ('admin', 'owner', 'editor')
    )
  );

DROP POLICY IF EXISTS ag_agentes_delete_auth ON public.ag_agentes;
CREATE POLICY ag_agentes_delete_auth ON public.ag_agentes
  FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.tenant_memberships tm
      WHERE tm.tenant_id = ag_agentes.empresa_id
        AND tm.user_id = auth.uid()
        AND tm.role IN ('admin', 'owner')
    )
  );
