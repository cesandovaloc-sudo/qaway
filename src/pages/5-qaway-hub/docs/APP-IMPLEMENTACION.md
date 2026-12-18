# APP-IMPLEMENTACION — 5-qaway-hub

**Ruta:** `/hub` (canónica)
**Última actualización:** 2026-12-17

## Estructura

- `HubPage.jsx` — portada activa del Hub (azul).
- `HubPageLegacy.jsx` — portada naranja congelada (secundaria/referencia).
- `0-panel/`, `1-crm/`, `2-agentes/`, `3-academy/`, `4-gestor_proyectos/`, `5-agendas/`, `6-clinicas/`, `7-creador de Contenido/`, `8-inventario/`, `9-...`, `10-...`, `13-Creador Actas/`, `14-blog/`, `16-Creador de Isntructivos/` — apps internas del Hub.
- `docs/` — documentación del Hub (este archivo, bitácora, iniciativas).

## Convenciones

- Documentación de iniciativas transversales vive en `docs/` (raíz del repo); la específica del Hub vive aquí.
- No se dejan `.md` sueltos en la raíz del módulo; van en `docs/`.
- Vite no compila `.md` de `src/` a `dist/`.

## Seguridad

- Endurecimiento de `core_tenants` y `storage.objects` (logos, acad_covers, acad_resources, products): ver `docs/24-...` y `docs/25-...` en la raíz del repo.
- RLS por tenant en todas las apps; `is_platform_admin()` / `is_tenant_admin()` como helpers.

## Rutas

- `/hub` — portada (top-level, fuera de `<Layout />`).
- `/hub/<módulo>` — apps internas (dentro de `<Layout />`).
- Rutas huérfanas conectadas como secundarias/referencia en `src/router/AppRouter.jsx`.
