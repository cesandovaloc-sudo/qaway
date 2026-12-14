# Topbar Compartido (`src/shared/hub/`) y Deuda para Tenants

**Fecha:** 2026-12-14
**Alcance:** `src/shared/hub/HubAdminContextControls.tsx` + `src/pages/5-qaway-hub/4-gestor_proyectos/src/components/Topbar.tsx`

## Implementado
- Creado `src/shared/hub/HubAdminContextControls.tsx` con:
  1. **Waffle de Apps** (`HUB_APPS_CATALOG`).
  2. **Selector de Tenant** con buscador por nombre/código y filtro opcional por app activa.
  3. **Buscador rápido `Ctrl+K`**.
- Integrado en `4-gestor_proyectos/src/components/Topbar.tsx` respetando el diseño actual de la app y **condicionado exclusivamente a `gp_is_platform_admin`** (Admin de Plataforma).

## Deuda técnica registrada (Tenants)
- Habilitar el selector multi-empresa y buscador `Ctrl+K` también para usuarios de tipo Tenant que pertenezcan a 2+ empresas (filtrando solo sus membresías activas), y migrar `0-panel/HubPanelPage.jsx` y `8-inventario` para consumir el mismo componente desde `src/shared/hub/`.
