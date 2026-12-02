-- =====================================================================
-- Fase C Cutover: Eliminar gestor_unidades y gestor_unidad_miembros
-- =====================================================================
-- 1) Agrega orden a public.gp_sedes e índice jerárquico.
-- 2) Migra filas faltantes de gestor_unidades hacia gp_sedes.
-- 3) Crea public.gp_sede_miembros (sede_id uuid -> gp_sedes(id)) con RLS
--    y migra los datos de gestor_unidad_miembros.
-- 4) Migra user_invites (sede_id) y actualiza handle_new_user().
-- 5) Apunta gp_config_gestion_proyectos.unidad_responsable_id (y las FKs
--    pendientes de gp_nodos_edt, gp_personas, gp_proyecto_unidades_r) a gp_sedes(id).
-- 6) DROP TABLE gestor_unidad_miembros y gestor_unidades.
-- =====================================================================

-- ─── 1. Columna orden en gp_sedes ───
ALTER TABLE public.gp_sedes
  ADD COLUMN IF NOT EXISTS orden integer;

CREATE INDEX IF NOT EXISTS idx_gp_sedes_empresa_padre_orden
  ON public.gp_sedes (empresa_id, sede_padre_id, orden);

-- ─── 2. Migrar filas faltantes de gestor_unidades hacia gp_sedes ───
INSERT INTO public.gp_sedes (
  id,
  empresa_id,
  tipo_codigo,
  codigo,
  nombre,
  direccion,
  departamento,
  sede_padre_id,
  es_principal,
  activo,
  estado,
  is_deleted,
  orden,
  metadata,
  created_at,
  updated_at
)
SELECT
  gu.id::uuid,
  gu.tenant_id::uuid,
  CASE gu.unit_type
    WHEN 'central' THEN 'oficina'
    WHEN 'oficina' THEN 'oficina'
    WHEN 'jefatura' THEN 'oficina'
    WHEN 'departamento' THEN 'oficina'
    WHEN 'dre' THEN 'sede_operativa'
    WHEN 'ugel' THEN 'sede_operativa'
    WHEN 'obra' THEN 'sede_operativa'
    WHEN 'tienda' THEN 'sucursal'
    ELSE 'otra'
  END,
  gu.code,
  gu.name,
  gu.address,
  gu.region,
  NULL,
  false,
  (gu.status = 'active'),
  CASE WHEN gu.status = 'active' THEN 'activo' ELSE 'inactivo' END,
  COALESCE(gu.is_deleted, false),
  gu.orden,
  COALESCE(gu.metadata, '{}'::jsonb) || jsonb_build_object(
    'origen_gestor_unidad_id', gu.id,
    'origen_unit_type', gu.unit_type
  ),
  COALESCE(gu.created_at, now()),
  COALESCE(gu.updated_at, now())
FROM public.gestor_unidades gu
WHERE gu.tenant_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM public.gp_sedes s
    WHERE s.metadata->>'origen_gestor_unidad_id' = gu.id
       OR s.id::text = gu.id
  )
ON CONFLICT (id) DO NOTHING;

-- Enlazar sede_padre_id de las unidades recién migradas
UPDATE public.gp_sedes s
SET sede_padre_id = padre.id
FROM public.gestor_unidades gu
JOIN public.gp_sedes padre
  ON padre.metadata->>'origen_gestor_unidad_id' = gu.parent_unit_id
  OR padre.id::text = gu.parent_unit_id
WHERE (s.metadata->>'origen_gestor_unidad_id' = gu.id OR s.id::text = gu.id)
  AND gu.parent_unit_id IS NOT NULL
  AND s.sede_padre_id IS NULL;

-- ─── 3. Crear public.gp_sede_miembros + RLS + migrar datos ───
CREATE TABLE IF NOT EXISTS public.gp_sede_miembros (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  sede_id uuid NOT NULL REFERENCES public.gp_sedes(id) ON DELETE CASCADE,
  user_id uuid REFERENCES public.users(id) ON DELETE SET NULL,
  responsibility text,
  is_primary boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS gp_sede_miembros_sede_idx ON public.gp_sede_miembros(sede_id);
CREATE INDEX IF NOT EXISTS gp_sede_miembros_user_idx ON public.gp_sede_miembros(user_id);
CREATE INDEX IF NOT EXISTS gp_sede_miembros_empresa_idx ON public.gp_sede_miembros(empresa_id);

CREATE UNIQUE INDEX IF NOT EXISTS gp_sede_miembros_sede_user_uniq
  ON public.gp_sede_miembros(sede_id, user_id)
  WHERE user_id IS NOT NULL;

ALTER TABLE public.gp_sede_miembros ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "gp_sede_miembros_plataforma_all" ON public.gp_sede_miembros;
CREATE POLICY "gp_sede_miembros_plataforma_all"
  ON public.gp_sede_miembros FOR ALL TO authenticated
  USING (public.gp_is_platform_admin())
  WITH CHECK (public.gp_is_platform_admin());

DROP POLICY IF EXISTS "gp_sede_miembros_select_empresa" ON public.gp_sede_miembros;
CREATE POLICY "gp_sede_miembros_select_empresa"
  ON public.gp_sede_miembros FOR SELECT TO authenticated
  USING (
    public.gp_is_platform_admin()
    OR public.gp_is_empresa_member(empresa_id)
  );

DROP POLICY IF EXISTS "gp_sede_miembros_insert_empresa" ON public.gp_sede_miembros;
CREATE POLICY "gp_sede_miembros_insert_empresa"
  ON public.gp_sede_miembros FOR INSERT TO authenticated
  WITH CHECK (
    public.gp_is_platform_admin()
    OR (
      public.gp_empresa_has_role(empresa_id, ARRAY['admin'::text, 'editor'::text])
      AND EXISTS (
        SELECT 1 FROM public.gp_sedes s
        WHERE s.id = sede_id
          AND s.empresa_id = gp_sede_miembros.empresa_id
      )
    )
  );

DROP POLICY IF EXISTS "gp_sede_miembros_update_empresa" ON public.gp_sede_miembros;
CREATE POLICY "gp_sede_miembros_update_empresa"
  ON public.gp_sede_miembros FOR UPDATE TO authenticated
  USING (
    public.gp_is_platform_admin()
    OR public.gp_empresa_has_role(empresa_id, ARRAY['admin'::text, 'editor'::text])
  )
  WITH CHECK (
    public.gp_is_platform_admin()
    OR (
      public.gp_empresa_has_role(empresa_id, ARRAY['admin'::text, 'editor'::text])
      AND EXISTS (
        SELECT 1 FROM public.gp_sedes s
        WHERE s.id = sede_id
          AND s.empresa_id = gp_sede_miembros.empresa_id
      )
    )
  );

DROP POLICY IF EXISTS "gp_sede_miembros_delete_empresa" ON public.gp_sede_miembros;
CREATE POLICY "gp_sede_miembros_delete_empresa"
  ON public.gp_sede_miembros FOR DELETE TO authenticated
  USING (
    public.gp_is_platform_admin()
    OR public.gp_empresa_has_role(empresa_id, ARRAY['admin'::text, 'editor'::text])
  );

INSERT INTO public.gp_sede_miembros (
  id,
  empresa_id,
  sede_id,
  user_id,
  responsibility,
  is_primary,
  status,
  metadata,
  created_at,
  updated_at
)
SELECT
  gum.id,
  COALESCE(gum.tenant_id, s.empresa_id),
  s.id,
  gum.user_id,
  gum.responsibility,
  gum.is_primary,
  gum.status,
  gum.metadata,
  gum.created_at,
  gum.updated_at
FROM public.gestor_unidad_miembros gum
JOIN public.gp_sedes s
  ON s.metadata->>'origen_gestor_unidad_id' = gum.unit_id
  OR s.id::text = gum.unit_id
ON CONFLICT (sede_id, user_id) WHERE user_id IS NOT NULL DO NOTHING;

-- ─── 4. user_invites (sede_id) + handle_new_user() ───
ALTER TABLE public.user_invites
  ADD COLUMN IF NOT EXISTS sede_id uuid REFERENCES public.gp_sedes(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS user_invites_sede_idx ON public.user_invites(sede_id);

UPDATE public.user_invites ui
SET sede_id = s.id
FROM public.gp_sedes s
WHERE ui.unidad_id IS NOT NULL
  AND ui.sede_id IS NULL
  AND (s.metadata->>'origen_gestor_unidad_id' = ui.unidad_id OR s.id::text = ui.unidad_id);

ALTER TABLE public.user_invites
  DROP CONSTRAINT IF EXISTS user_invites_unidad_id_fkey;

DROP INDEX IF EXISTS public.user_invites_unidad_idx;

ALTER TABLE public.user_invites
  DROP COLUMN IF EXISTS unidad_id;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_invite public.user_invites%rowtype;
BEGIN
  SELECT * INTO v_invite FROM public.user_invites
  WHERE lower(email) = lower(new.email)
    AND accepted_at IS NULL
    AND expires_at > now()
  ORDER BY created_at DESC
  LIMIT 1;

  IF found THEN
    INSERT INTO public.users (id, email, full_name, last_name, role, tenant_id)
    VALUES (
      new.id, new.email,
      coalesce(new.raw_user_meta_data ->> 'full_name', new.email),
      coalesce(new.raw_user_meta_data ->> 'last_name', null),
      v_invite.role, v_invite.tenant_id
    )
    ON CONFLICT (id) DO UPDATE SET
      email = excluded.email,
      full_name = coalesce(excluded.full_name, public.users.full_name),
      last_name = coalesce(excluded.last_name, public.users.last_name);

    INSERT INTO public.user_app_roles (user_id, tenant_id, app_id, role)
    SELECT new.id, v_invite.tenant_id, a.id, v_invite.role
    FROM public.app_catalog a
    WHERE a.slug = ANY (v_invite.app_slugs)
    ON CONFLICT (user_id, tenant_id, app_id) DO UPDATE SET role = excluded.role;

    IF v_invite.sede_id IS NOT NULL AND EXISTS (
      SELECT 1 FROM public.gp_sedes s
      WHERE s.id = v_invite.sede_id
        AND s.empresa_id = v_invite.tenant_id
        AND s.is_deleted = false
    ) THEN
      INSERT INTO public.gp_sede_miembros (empresa_id, sede_id, user_id, is_primary, status)
      VALUES (v_invite.tenant_id, v_invite.sede_id, new.id, true, 'active')
      ON CONFLICT (sede_id, user_id) WHERE user_id IS NOT NULL DO UPDATE
        SET status = 'active', updated_at = now();
    END IF;

    UPDATE public.user_invites SET accepted_at = now() WHERE id = v_invite.id;
  ELSE
    INSERT INTO public.users (id, email, full_name, last_name, role, tenant_id)
    VALUES (
      new.id, new.email,
      coalesce(new.raw_user_meta_data ->> 'full_name', new.email),
      coalesce(new.raw_user_meta_data ->> 'last_name', null),
      'viewer', null
    )
    ON CONFLICT (id) DO UPDATE SET
      email = excluded.email,
      full_name = coalesce(excluded.full_name, public.users.full_name),
      last_name = coalesce(excluded.last_name, public.users.last_name);
  END IF;
  RETURN new;
END;
$$;

-- ─── 5. Repuntar gp_config_gestion_proyectos.unidad_responsable_id y demás FKs hacia gp_sedes(id) ───
ALTER TABLE public.gp_config_gestion_proyectos
  DROP CONSTRAINT IF EXISTS gp_config_gestion_proyectos_unidad_responsable_id_fkey;

UPDATE public.gp_config_gestion_proyectos cfg
SET unidad_responsable_id = s.id::text
FROM public.gp_sedes s
WHERE cfg.unidad_responsable_id IS NOT NULL
  AND (s.metadata->>'origen_gestor_unidad_id' = cfg.unidad_responsable_id OR s.id::text = cfg.unidad_responsable_id);

UPDATE public.gp_config_gestion_proyectos cfg
SET unidad_responsable_id = NULL
WHERE cfg.unidad_responsable_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM public.gp_sedes s WHERE s.id::text = cfg.unidad_responsable_id
  );

ALTER TABLE public.gp_config_gestion_proyectos
  ALTER COLUMN unidad_responsable_id TYPE uuid USING unidad_responsable_id::uuid;

ALTER TABLE public.gp_config_gestion_proyectos
  ADD CONSTRAINT gp_config_gestion_proyectos_unidad_responsable_id_fkey
  FOREIGN KEY (unidad_responsable_id)
  REFERENCES public.gp_sedes(id)
  ON DELETE SET NULL;

-- Repuntar FKs secundarias hacia gp_sedes(id)
ALTER TABLE public.gp_nodos_edt
  DROP CONSTRAINT IF EXISTS gp_nodos_edt_sede_unidad_id_fkey;
UPDATE public.gp_nodos_edt n
SET sede_unidad_id = s.id::text
FROM public.gp_sedes s
WHERE n.sede_unidad_id IS NOT NULL
  AND (s.metadata->>'origen_gestor_unidad_id' = n.sede_unidad_id OR s.id::text = n.sede_unidad_id);
UPDATE public.gp_nodos_edt n
SET sede_unidad_id = NULL
WHERE n.sede_unidad_id IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM public.gp_sedes s WHERE s.id::text = n.sede_unidad_id);
ALTER TABLE public.gp_nodos_edt
  ALTER COLUMN sede_unidad_id TYPE uuid USING sede_unidad_id::uuid;
ALTER TABLE public.gp_nodos_edt
  ADD CONSTRAINT gp_nodos_edt_sede_unidad_id_fkey
  FOREIGN KEY (sede_unidad_id) REFERENCES public.gp_sedes(id) ON DELETE SET NULL;

ALTER TABLE public.gp_personas
  DROP CONSTRAINT IF EXISTS gp_personas_unidad_id_fkey;
UPDATE public.gp_personas p
SET unidad_id = s.id::text
FROM public.gp_sedes s
WHERE p.unidad_id IS NOT NULL
  AND (s.metadata->>'origen_gestor_unidad_id' = p.unidad_id OR s.id::text = p.unidad_id);
UPDATE public.gp_personas p
SET unidad_id = NULL
WHERE p.unidad_id IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM public.gp_sedes s WHERE s.id::text = p.unidad_id);
ALTER TABLE public.gp_personas
  ALTER COLUMN unidad_id TYPE uuid USING unidad_id::uuid;
ALTER TABLE public.gp_personas
  ADD CONSTRAINT gp_personas_unidad_id_fkey
  FOREIGN KEY (unidad_id) REFERENCES public.gp_sedes(id) ON DELETE SET NULL;

ALTER TABLE public.gp_proyecto_unidades_r
  DROP CONSTRAINT IF EXISTS gp_proyecto_unidades_r_unidad_id_fkey;
DELETE FROM public.gp_proyecto_unidades_r pu
WHERE NOT EXISTS (
  SELECT 1 FROM public.gp_sedes s
  WHERE s.metadata->>'origen_gestor_unidad_id' = pu.unidad_id OR s.id::text = pu.unidad_id
);
ALTER TABLE public.gp_proyecto_unidades_r
  ALTER COLUMN unidad_id TYPE uuid USING unidad_id::uuid;
ALTER TABLE public.gp_proyecto_unidades_r
  ADD CONSTRAINT gp_proyecto_unidades_r_unidad_id_fkey
  FOREIGN KEY (unidad_id) REFERENCES public.gp_sedes(id) ON DELETE CASCADE;

-- ─── 6. DROP de tablas legadas ───
DROP TABLE IF EXISTS public.gestor_unidad_miembros;
DROP TABLE IF EXISTS public.gestor_unidades;
