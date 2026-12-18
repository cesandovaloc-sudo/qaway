-- [EJECUTADO Y VALIDADO — 2026-12-17]
-- Endurecimiento de policies de Storage restantes: acad_covers, acad_resources, products.
-- Complementa 20261217180000 (core_tenants + logos).

-- ============================================================
-- 1. acad_covers: insert/update acotados a tenant del archivo
-- ============================================================

DROP POLICY IF EXISTS acad_covers_auth_insert ON storage.objects;
CREATE POLICY acad_covers_auth_insert ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'acad_covers'
    AND (
      public.is_platform_admin()
      OR (
        public.is_tenant_admin()
        AND (storage.foldername(name))[1] = public.get_auth_tenant_id()::text
      )
    )
  );

DROP POLICY IF EXISTS acad_covers_auth_update ON storage.objects;
CREATE POLICY acad_covers_auth_update ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id = 'acad_covers'
    AND (
      public.is_platform_admin()
      OR (
        public.is_tenant_admin()
        AND (storage.foldername(name))[1] = public.get_auth_tenant_id()::text
      )
      OR (owner = (SELECT auth.uid()))
    )
  )
  WITH CHECK (
    bucket_id = 'acad_covers'
    AND (
      public.is_platform_admin()
      OR (
        public.is_tenant_admin()
        AND (storage.foldername(name))[1] = public.get_auth_tenant_id()::text
      )
      OR (owner = (SELECT auth.uid()))
    )
  );

-- ============================================================
-- 2. acad_resources: select e insert acotados al tenant del curso (foldername[1]=course_id)
-- ============================================================

DROP POLICY IF EXISTS acad_resources_auth_select ON storage.objects;
CREATE POLICY acad_resources_auth_select ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'acad_resources'
    AND (
      public.is_platform_admin()
      OR EXISTS (
        SELECT 1
        FROM public.core_tenant_memberships tm
        JOIN public.acad_courses c ON c.tenant_id = tm.tenant_id
        WHERE tm.user_id = (SELECT auth.uid())
          AND tm.status = 'active'
          AND c.id::text = (storage.foldername(name))[1]
      )
    )
  );

DROP POLICY IF EXISTS acad_resources_auth_insert ON storage.objects;
CREATE POLICY acad_resources_auth_insert ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'acad_resources'
    AND (
      public.is_platform_admin()
      OR EXISTS (
        SELECT 1
        FROM public.core_tenant_memberships tm
        JOIN public.acad_courses c ON c.tenant_id = tm.tenant_id
        WHERE tm.user_id = (SELECT auth.uid())
          AND tm.status = 'active'
          AND tm.role = ANY (ARRAY['admin'::text, 'editor'::text])
          AND c.id::text = (storage.foldername(name))[1]
      )
    )
  );

-- ============================================================
-- 3. products: insert restringido a platform admin o tenant admin
-- ============================================================

DROP POLICY IF EXISTS products_authenticated_insert ON storage.objects;
CREATE POLICY products_authenticated_insert ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'products'
    AND (public.is_platform_admin() OR public.is_tenant_admin())
  );
