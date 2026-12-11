# AGENTS.md — Panel Hub

Módulo: `src/pages/5-qaway-hub/0-panel/`. App interna (panel) del Qaway Hub. Modo: panel (sin web ni dual).

## Alcance
- Super Admin + Tenant Admin + trabajadores. Shell único en `HubPanelPage.jsx` (pendiente de extracción a `src/App.jsx`).
- Rutas: `/hub/panel/*` (ver `src/config/routes.js`).

## Reglas
- CSS scoped bajo `.panel-v1`. Prohibido `body`, `html`, `*`, `h1`, `button` globales.
- Sin emojis en UI: iconos `lucide-react`.
- Tipografía: escala fija (ver `src/shared/styles/tokens.css`). Prohibido `text-[10px]`, `text-[11px]`, `font-size` inline.
- Rutas: fuente única en `src/config/routes.js`. Prohibido '/hub/...' a mano en vistas.
- Supabase: entrar por `src/services/`. Prohibido `supabase.from(...)` directo en vistas (deuda en curso).
- Módulos: `src/modules/<Modulo>/<Modulo>Module.jsx`.
- Validación: `npm run typecheck` + búsquedas de control. Prohibido `build`/`build:dev` sin autorización. No `push`.