-- ============================================================
-- CLINICA FASE 1 — app_catalog + suscripcion tenant CoraVet
-- [EJECUTADO Y VALIDADO EN BASE] el 2026-12-14
-- App: Clínica (6-clinicas)
-- Solo catálogo y suscripción. No toca datos de negocio.
-- ============================================================

begin;

-- 1. Registrar la app en el catálogo (idempotente).
insert into public.app_catalog (slug, name)
values ('clinica', 'Clínica')
on conflict (slug) do nothing;

-- 2. Suscripción del tenant dueño (CoraVet), idempotente.
insert into public.tenant_app_subscriptions (tenant_id, app_id, plan, status)
select '06bacf31-6699-4ef5-9843-e58b835c6b2b'::uuid, a.id, 'basico', 'active'
from public.app_catalog a
where a.slug = 'clinica'
on conflict (tenant_id, app_id) do nothing;

-- 3. Control.
select slug, name from public.app_catalog where slug = 'clinica';

commit;

-- RESULTADO DE LA EJECUCION (2026-12-14)
-- slug    | name
-- clinica | Clínica

-- ROLLBACK
-- delete from public.tenant_app_subscriptions
--   where tenant_id = '06bacf31-6699-4ef5-9843-e58b835c6b2b'::uuid
--     and app_id = (select id from public.app_catalog where slug = 'clinica');
-- delete from public.app_catalog where slug = 'clinica';
