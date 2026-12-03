-- Permite leer desde public.users a integrantes vinculados al tenant vía tenant_memberships
-- (soporte multi-tenant para directorios como Roles de Gestor de Proyectos).

DROP POLICY IF EXISTS "users_tenant_read" ON public.users;
CREATE POLICY "users_tenant_read" ON public.users
  FOR SELECT
  USING (
    public.is_tenant_member()
    AND (
      tenant_id = public.get_auth_tenant_id()
      OR EXISTS (
        SELECT 1
        FROM public.tenant_memberships tm
        WHERE tm.user_id = users.id
          AND tm.tenant_id = public.get_auth_tenant_id()
          AND tm.status = 'active'
      )
    )
  );
