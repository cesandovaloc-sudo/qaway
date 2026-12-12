-- Migración propuesta 2026-12-12. NO EJECUTADA por el agente.
-- Objetivo: dar las llaves mínimas del rol Editor a los editores del Gestor que
-- ya existían antes del trigger trg_uar_gp_permisos_minimos.
-- Medición 2026-12-12: 3 editores con permissions = {}.
-- Solo toca filas de la app 'gestor-proyectos' con role 'editor' y permissions vacío.
-- No quita llaves a nadie: suma las dos mínimas.

begin;

update public.user_app_roles r
set permissions = coalesce(r.permissions, '{}'::jsonb)
                  || jsonb_build_object('gp.editar_proyecto', true, 'gp.administrar_edt', true)
from public.app_catalog a
where a.id = r.app_id
  and a.slug = 'gestor-proyectos'
  and r.role = 'editor'
  and coalesce(r.permissions, '{}'::jsonb) = '{}'::jsonb;

commit;

-- Control: debe dar 0
select count(*) as editores_sin_llaves
from public.user_app_roles r
join public.app_catalog a on a.id = r.app_id
where a.slug = 'gestor-proyectos'
  and r.role = 'editor'
  and coalesce(r.permissions, '{}'::jsonb) = '{}'::jsonb;

-- Rollback: no automático. Para devolver una fila a vacío:
-- update public.user_app_roles set permissions = '{}'::jsonb where user_id = '<uuid>';
