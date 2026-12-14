-- Migración: Creación de tablas web_* faltantes con estándar de seguridad y RLS
-- Fecha: 2026-12-14
-- Docs: docs/20-Migracion_tablas_web_publica/

BEGIN;

-- 1. web_prospectos
CREATE TABLE IF NOT EXISTS public.web_prospectos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_name text NOT NULL,
  contact_info text NOT NULL,
  source text NOT NULL DEFAULT 'Web',
  stage text NOT NULL DEFAULT 'new',
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_web_prospectos_stage_created
  ON public.web_prospectos (stage, created_at DESC);

DROP TRIGGER IF EXISTS trg_web_prospectos_updated_at ON public.web_prospectos;
CREATE TRIGGER trg_web_prospectos_updated_at
  BEFORE UPDATE ON public.web_prospectos
  FOR EACH ROW EXECUTE FUNCTION public.set_web_updated_at();

CREATE OR REPLACE FUNCTION public.enforce_web_prospectos_defaults()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  IF coalesce(auth.role(), '') <> 'authenticated' THEN
    NEW.stage := 'new';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_web_prospectos_defaults ON public.web_prospectos;
CREATE TRIGGER trg_web_prospectos_defaults
  BEFORE INSERT ON public.web_prospectos
  FOR EACH ROW EXECUTE FUNCTION public.enforce_web_prospectos_defaults();

ALTER TABLE public.web_prospectos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "web_prospectos_public_insert"
  ON public.web_prospectos FOR INSERT
  TO anon, authenticated
  WITH CHECK (length(trim(client_name)) > 0 AND length(trim(contact_info)) > 0);

CREATE POLICY "web_prospectos_auth_select"
  ON public.web_prospectos FOR SELECT
  TO authenticated
  USING ((select auth.role()) = 'authenticated');

CREATE POLICY "web_prospectos_auth_update"
  ON public.web_prospectos FOR UPDATE
  TO authenticated
  USING ((select auth.role()) = 'authenticated')
  WITH CHECK ((select auth.role()) = 'authenticated');

CREATE POLICY "web_prospectos_auth_delete"
  ON public.web_prospectos FOR DELETE
  TO authenticated
  USING ((select auth.role()) = 'authenticated');

-- 2. web_briefs
CREATE TABLE IF NOT EXISTS public.web_briefs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  representante text NOT NULL,
  empresa text NOT NULL,
  rubro text NOT NULL,
  ruc text,
  ciudad text NOT NULL,
  direccion text NOT NULL,
  telefono_empresa text NOT NULL,
  email_empresa text NOT NULL,
  web text,
  redes text,
  contacto_nombre text NOT NULL,
  contacto_cargo text NOT NULL,
  contacto_telefono text NOT NULL,
  origen_nombre text NOT NULL,
  motivacion text NOT NULL,
  anio_inicio text NOT NULL,
  productos_servicios text NOT NULL,
  factor_diferencial text NOT NULL,
  competidores text NOT NULL,
  personalidad text[] NOT NULL DEFAULT '{}'::text[],
  personalidad_descripcion text NOT NULL,
  colores_preferidos text,
  colores_razon text,
  colores_no_gustan text,
  colores_no_razon text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_web_briefs_created
  ON public.web_briefs (created_at DESC);

DROP TRIGGER IF EXISTS trg_web_briefs_updated_at ON public.web_briefs;
CREATE TRIGGER trg_web_briefs_updated_at
  BEFORE UPDATE ON public.web_briefs
  FOR EACH ROW EXECUTE FUNCTION public.set_web_updated_at();

ALTER TABLE public.web_briefs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "web_briefs_public_insert"
  ON public.web_briefs FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    length(trim(representante)) > 0
    AND length(trim(empresa)) > 0
    AND length(trim(email_empresa)) > 3
  );

CREATE POLICY "web_briefs_auth_select"
  ON public.web_briefs FOR SELECT
  TO authenticated
  USING ((select auth.role()) = 'authenticated');

CREATE POLICY "web_briefs_auth_update"
  ON public.web_briefs FOR UPDATE
  TO authenticated
  USING ((select auth.role()) = 'authenticated')
  WITH CHECK ((select auth.role()) = 'authenticated');

CREATE POLICY "web_briefs_auth_delete"
  ON public.web_briefs FOR DELETE
  TO authenticated
  USING ((select auth.role()) = 'authenticated');

-- 3. web_proyectos
CREATE TABLE IF NOT EXISTS public.web_proyectos (
  id text PRIMARY KEY,
  title text NOT NULL,
  subtitle text,
  categories text[] NOT NULL DEFAULT '{}'::text[],
  tags text[] NOT NULL DEFAULT '{}'::text[],
  image_url text,
  public boolean NOT NULL DEFAULT true,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_web_proyectos_public
  ON public.web_proyectos (public, created_at DESC);

DROP TRIGGER IF EXISTS trg_web_proyectos_updated_at ON public.web_proyectos;
CREATE TRIGGER trg_web_proyectos_updated_at
  BEFORE UPDATE ON public.web_proyectos
  FOR EACH ROW EXECUTE FUNCTION public.set_web_updated_at();

ALTER TABLE public.web_proyectos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "web_proyectos_public_select"
  ON public.web_proyectos FOR SELECT
  TO anon, authenticated
  USING (public = true);

CREATE POLICY "web_proyectos_auth_select"
  ON public.web_proyectos FOR SELECT
  TO authenticated
  USING ((select auth.role()) = 'authenticated');

CREATE POLICY "web_proyectos_auth_insert"
  ON public.web_proyectos FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.role()) = 'authenticated');

CREATE POLICY "web_proyectos_auth_update"
  ON public.web_proyectos FOR UPDATE
  TO authenticated
  USING ((select auth.role()) = 'authenticated')
  WITH CHECK ((select auth.role()) = 'authenticated');

CREATE POLICY "web_proyectos_auth_delete"
  ON public.web_proyectos FOR DELETE
  TO authenticated
  USING ((select auth.role()) = 'authenticated');

-- 4. web_recursos
CREATE TABLE IF NOT EXISTS public.web_recursos (
  id text PRIMARY KEY,
  slug text NOT NULL UNIQUE,
  category text NOT NULL DEFAULT 'scripts',
  category_label text,
  title text NOT NULL,
  description text,
  type text NOT NULL DEFAULT 'Recurso',
  badge text NOT NULL DEFAULT 'Gratis',
  published_at timestamptz,
  public boolean NOT NULL DEFAULT true,
  home_section text NOT NULL DEFAULT 'starter',
  path text,
  image_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_web_recursos_public_category
  ON public.web_recursos (public, category, published_at DESC);

DROP TRIGGER IF EXISTS trg_web_recursos_updated_at ON public.web_recursos;
CREATE TRIGGER trg_web_recursos_updated_at
  BEFORE UPDATE ON public.web_recursos
  FOR EACH ROW EXECUTE FUNCTION public.set_web_updated_at();

ALTER TABLE public.web_recursos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "web_recursos_public_select"
  ON public.web_recursos FOR SELECT
  TO anon, authenticated
  USING (public = true);

CREATE POLICY "web_recursos_auth_select"
  ON public.web_recursos FOR SELECT
  TO authenticated
  USING ((select auth.role()) = 'authenticated');

CREATE POLICY "web_recursos_auth_insert"
  ON public.web_recursos FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.role()) = 'authenticated');

CREATE POLICY "web_recursos_auth_update"
  ON public.web_recursos FOR UPDATE
  TO authenticated
  USING ((select auth.role()) = 'authenticated')
  WITH CHECK ((select auth.role()) = 'authenticated');

CREATE POLICY "web_recursos_auth_delete"
  ON public.web_recursos FOR DELETE
  TO authenticated
  USING ((select auth.role()) = 'authenticated');

-- 5. web_blog_visitas
CREATE TABLE IF NOT EXISTS public.web_blog_visitas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL,
  title text,
  category text,
  referrer text,
  utm_source text,
  utm_medium text,
  utm_campaign text,
  device text,
  browser text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_web_blog_visitas_slug_created
  ON public.web_blog_visitas (slug, created_at DESC);

DROP TRIGGER IF EXISTS trg_web_blog_visitas_updated_at ON public.web_blog_visitas;
CREATE TRIGGER trg_web_blog_visitas_updated_at
  BEFORE UPDATE ON public.web_blog_visitas
  FOR EACH ROW EXECUTE FUNCTION public.set_web_updated_at();

ALTER TABLE public.web_blog_visitas ENABLE ROW LEVEL SECURITY;

CREATE POLICY "web_blog_visitas_public_insert"
  ON public.web_blog_visitas FOR INSERT
  TO anon, authenticated
  WITH CHECK (length(trim(slug)) > 0);

CREATE POLICY "web_blog_visitas_auth_select"
  ON public.web_blog_visitas FOR SELECT
  TO authenticated
  USING ((select auth.role()) = 'authenticated');

CREATE POLICY "web_blog_visitas_auth_update"
  ON public.web_blog_visitas FOR UPDATE
  TO authenticated
  USING ((select auth.role()) = 'authenticated')
  WITH CHECK ((select auth.role()) = 'authenticated');

CREATE POLICY "web_blog_visitas_auth_delete"
  ON public.web_blog_visitas FOR DELETE
  TO authenticated
  USING ((select auth.role()) = 'authenticated');

COMMIT;
