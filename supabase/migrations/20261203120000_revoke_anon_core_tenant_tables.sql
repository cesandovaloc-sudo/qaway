-- Fase C (modulo Agentes): cerrar acceso anonimo a tablas sensibles del HUB.
-- Contexto: anon conservaba SELECT/INSERT/UPDATE/DELETE sobre tablas con RLS
-- que solo deben consumirse dentro de una sesion autenticada.
-- No cambia datos ni estructura; solo privilegios y roles de politicas.

begin;

-- 1) Revocar privilegios del rol anonimo (los grants eran explicitos al rol).
revoke all on table public.ai_suggestions from anon;
revoke all on table public.tenant_app_subscriptions from anon;
revoke all on table public.tenant_memberships from anon;

-- 2) Reafirmar el contrato para sesiones autenticadas y servicio.
grant select, insert, update, delete on table public.ai_suggestions to authenticated;
grant select, insert, update, delete on table public.tenant_app_subscriptions to authenticated;
grant select, insert, update, delete on table public.tenant_memberships to authenticated;

grant all on table public.ai_suggestions to service_role;
grant all on table public.tenant_app_subscriptions to service_role;
grant all on table public.tenant_memberships to service_role;

-- 3) Endurecer politicas: de PUBLIC (incluye anon) a solo authenticated.
alter policy "ai_suggestions_tenant_all" on public.ai_suggestions to authenticated;
alter policy "tas_admin_all" on public.tenant_app_subscriptions to authenticated;
alter policy "tas_tenant_admin_manage" on public.tenant_app_subscriptions to authenticated;
alter policy "tas_tenant_read" on public.tenant_app_subscriptions to authenticated;
alter policy "tenant_memberships_admin_manage" on public.tenant_memberships to authenticated;
alter policy "tenant_memberships_select_own" on public.tenant_memberships to authenticated;

commit;
