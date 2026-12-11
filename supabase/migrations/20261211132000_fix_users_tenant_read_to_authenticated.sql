-- Restringe la política users_tenant_read a sesiones autenticadas.
-- Evita que consultas anónimas con join a public.users (p.ej. catálogo público
-- de Academy con instructor:instructor_id) evalúen tenant_memberships como anon.
ALTER POLICY "users_tenant_read" ON public.users TO authenticated;
