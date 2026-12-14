-- Migración: Renombrado de tablas públicas a prefijo web_* y hardening RLS
-- Fecha: 2026-12-14
-- Docs: docs/20-Migracion_tablas_web_publica/

BEGIN;

-- 1. Renombrado de tablas existentes
ALTER TABLE public.posts RENAME TO web_blog_articulos;
ALTER TABLE public.blog_comments RENAME TO web_blog_comentarios;
ALTER TABLE public.newsletter_subscribers RENAME TO web_suscriptores;
ALTER TABLE public.resource_downloads RENAME TO web_descargas_recursos;

-- 2. Columnas estándar (updated_at)
ALTER TABLE public.web_blog_comentarios
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

ALTER TABLE public.web_suscriptores
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

ALTER TABLE public.web_descargas_recursos
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

-- 3. Trigger función para updated_at
CREATE OR REPLACE FUNCTION public.set_web_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_web_blog_articulos_updated_at ON public.web_blog_articulos;
CREATE TRIGGER trg_web_blog_articulos_updated_at
  BEFORE UPDATE ON public.web_blog_articulos
  FOR EACH ROW EXECUTE FUNCTION public.set_web_updated_at();

DROP TRIGGER IF EXISTS trg_web_blog_comentarios_updated_at ON public.web_blog_comentarios;
CREATE TRIGGER trg_web_blog_comentarios_updated_at
  BEFORE UPDATE ON public.web_blog_comentarios
  FOR EACH ROW EXECUTE FUNCTION public.set_web_updated_at();

DROP TRIGGER IF EXISTS trg_web_suscriptores_updated_at ON public.web_suscriptores;
CREATE TRIGGER trg_web_suscriptores_updated_at
  BEFORE UPDATE ON public.web_suscriptores
  FOR EACH ROW EXECUTE FUNCTION public.set_web_updated_at();

DROP TRIGGER IF EXISTS trg_web_descargas_recursos_updated_at ON public.web_descargas_recursos;
CREATE TRIGGER trg_web_descargas_recursos_updated_at
  BEFORE UPDATE ON public.web_descargas_recursos
  FOR EACH ROW EXECUTE FUNCTION public.set_web_updated_at();

-- 4. Candado en web_blog_comentarios: anon no puede auto-aprobar comentarios
CREATE OR REPLACE FUNCTION public.enforce_web_blog_comentario_defaults()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  IF coalesce(auth.role(), '') <> 'authenticated' THEN
    NEW.approved := false;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_web_blog_comentarios_defaults ON public.web_blog_comentarios;
CREATE TRIGGER trg_web_blog_comentarios_defaults
  BEFORE INSERT ON public.web_blog_comentarios
  FOR EACH ROW EXECUTE FUNCTION public.enforce_web_blog_comentario_defaults();

-- 5. Índices
CREATE INDEX IF NOT EXISTS idx_web_blog_articulos_status_published
  ON public.web_blog_articulos (status, published_at DESC);

CREATE INDEX IF NOT EXISTS idx_web_blog_comentarios_article_approved
  ON public.web_blog_comentarios (article_id, approved, created_at DESC);

CREATE UNIQUE INDEX IF NOT EXISTS uq_web_suscriptores_email
  ON public.web_suscriptores (lower(email));

CREATE INDEX IF NOT EXISTS idx_web_descargas_recursos_resource
  ON public.web_descargas_recursos (resource_id, created_at DESC);

-- 6. Limpieza de políticas legacy y creación de políticas separadas por operación

-- 6.1 web_blog_articulos
ALTER TABLE public.web_blog_articulos ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow all operations for anon editor" ON public.web_blog_articulos;
DROP POLICY IF EXISTS "posts_anon_delete_legacy" ON public.web_blog_articulos;
DROP POLICY IF EXISTS "posts_anon_update_legacy" ON public.web_blog_articulos;
DROP POLICY IF EXISTS "posts_anon_write_legacy" ON public.web_blog_articulos;
DROP POLICY IF EXISTS "posts_public_read" ON public.web_blog_articulos;
DROP POLICY IF EXISTS "posts_staff_all" ON public.web_blog_articulos;

CREATE POLICY "web_blog_articulos_public_select"
  ON public.web_blog_articulos FOR SELECT
  TO anon, authenticated
  USING (status = 'publicado');

CREATE POLICY "web_blog_articulos_auth_select"
  ON public.web_blog_articulos FOR SELECT
  TO authenticated
  USING ((select auth.role()) = 'authenticated');

CREATE POLICY "web_blog_articulos_auth_insert"
  ON public.web_blog_articulos FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.role()) = 'authenticated');

CREATE POLICY "web_blog_articulos_auth_update"
  ON public.web_blog_articulos FOR UPDATE
  TO authenticated
  USING ((select auth.role()) = 'authenticated')
  WITH CHECK ((select auth.role()) = 'authenticated');

CREATE POLICY "web_blog_articulos_auth_delete"
  ON public.web_blog_articulos FOR DELETE
  TO authenticated
  USING ((select auth.role()) = 'authenticated');

-- 6.2 web_blog_comentarios
ALTER TABLE public.web_blog_comentarios ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Permitir comentar públicamente" ON public.web_blog_comentarios;
DROP POLICY IF EXISTS "Ver comentarios aprobados públicamente" ON public.web_blog_comentarios;

CREATE POLICY "web_blog_comentarios_public_select"
  ON public.web_blog_comentarios FOR SELECT
  TO anon, authenticated
  USING (approved = true);

CREATE POLICY "web_blog_comentarios_public_insert"
  ON public.web_blog_comentarios FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    length(trim(name)) > 0
    AND length(trim(email)) > 0
    AND length(trim(comment)) > 0
    AND (approved = false OR (select auth.role()) = 'authenticated')
  );

CREATE POLICY "web_blog_comentarios_auth_select"
  ON public.web_blog_comentarios FOR SELECT
  TO authenticated
  USING ((select auth.role()) = 'authenticated');

CREATE POLICY "web_blog_comentarios_auth_update"
  ON public.web_blog_comentarios FOR UPDATE
  TO authenticated
  USING ((select auth.role()) = 'authenticated')
  WITH CHECK ((select auth.role()) = 'authenticated');

CREATE POLICY "web_blog_comentarios_auth_delete"
  ON public.web_blog_comentarios FOR DELETE
  TO authenticated
  USING ((select auth.role()) = 'authenticated');

-- 6.3 web_suscriptores
ALTER TABLE public.web_suscriptores ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Permitir suscripción pública" ON public.web_suscriptores;

CREATE POLICY "web_suscriptores_public_insert"
  ON public.web_suscriptores FOR INSERT
  TO anon, authenticated
  WITH CHECK (length(trim(email)) > 3 AND position('@' in email) > 1);

CREATE POLICY "web_suscriptores_auth_select"
  ON public.web_suscriptores FOR SELECT
  TO authenticated
  USING ((select auth.role()) = 'authenticated');

CREATE POLICY "web_suscriptores_auth_update"
  ON public.web_suscriptores FOR UPDATE
  TO authenticated
  USING ((select auth.role()) = 'authenticated')
  WITH CHECK ((select auth.role()) = 'authenticated');

CREATE POLICY "web_suscriptores_auth_delete"
  ON public.web_suscriptores FOR DELETE
  TO authenticated
  USING ((select auth.role()) = 'authenticated');

-- 6.4 web_descargas_recursos
ALTER TABLE public.web_descargas_recursos ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Permitir registro de descargas público" ON public.web_descargas_recursos;

CREATE POLICY "web_descargas_recursos_public_insert"
  ON public.web_descargas_recursos FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    length(trim(resource_id)) > 0
    AND length(trim(name)) > 0
    AND length(trim(email)) > 3
  );

CREATE POLICY "web_descargas_recursos_auth_select"
  ON public.web_descargas_recursos FOR SELECT
  TO authenticated
  USING ((select auth.role()) = 'authenticated');

CREATE POLICY "web_descargas_recursos_auth_update"
  ON public.web_descargas_recursos FOR UPDATE
  TO authenticated
  USING ((select auth.role()) = 'authenticated')
  WITH CHECK ((select auth.role()) = 'authenticated');

CREATE POLICY "web_descargas_recursos_auth_delete"
  ON public.web_descargas_recursos FOR DELETE
  TO authenticated
  USING ((select auth.role()) = 'authenticated');

COMMIT;

-- Rollback de referencia (no ejecutar):
-- BEGIN;
-- ALTER TABLE public.web_blog_articulos RENAME TO posts;
-- ALTER TABLE public.web_blog_comentarios RENAME TO blog_comments;
-- ALTER TABLE public.web_suscriptores RENAME TO newsletter_subscribers;
-- ALTER TABLE public.web_descargas_recursos RENAME TO resource_downloads;
-- COMMIT;
