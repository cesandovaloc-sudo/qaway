-- [EJECUTADO Y VALIDADO 2026-12-12] — `actualizados = 3`. Verificación posterior:
--   trigger_minimos = 1 · politicas_delegacion = 3 · editores_sin_llaves = 0
-- No re-ejecutar: ya no queda ningún editor con permissions vacío.
-- Objetivo: dar las llaves mínimas del rol Editor a los editores del Gestor que
-- ya existían antes del trigger trg_uar_gp_permisos_minimos.
-- Medición 2026-12-12: 3 editores con permissions = {}.
-- Solo toca filas de la app 'gestor-proyectos' con role 'editor' y permissions vacío.
-- No quita llaves a nadie: suma las dos mínimas.

-- Un solo comando: rellena y devuelve cuántas filas cambió.
with actualizados as (
  update public.user_app_roles r
  set permissions = coalesce(r.permissions, '{}'::jsonb)
                    || jsonb_build_object('gp.editar_proyecto', true, 'gp.administrar_edt', true)
  from public.app_catalog a
  where a.id = r.app_id
    and a.slug = 'gestor-proyectos'
    and r.role = 'editor'
    and coalesce(r.permissions, '{}'::jsonb) = '{}'::jsonb
  returning 1
)
select count(*) as actualizados from actualizados;

-- Rollback: no automático. Para devolver una fila a vacío:
-- update public.user_app_roles set permissions = '{}'::jsonb where user_id = '<uuid>';
