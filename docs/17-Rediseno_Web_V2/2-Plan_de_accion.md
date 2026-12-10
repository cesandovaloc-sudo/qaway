# 2. Plan de Acción — Primer Ejercicio Web v2

**Fecha:** 2026-12-06

1. Crear carpeta aislada `src/pages/14-web-v2/` con `shared/tokens.css` (paleta azul corporativo `--qw2-*` bajo `.qw-v2`) y `shared/WebV2Shell.jsx` (composición por `children` / slots).
2. Copiar sin alterar diseño:
   - `MondayInventarioLandingPage.jsx` → `src/pages/14-web-v2/landings/inventario/InventarioLandingV2Page.jsx`
   - `8-desarollo web/` → `src/pages/14-web-v2/landings/desarrollo-web/` (`DesarrolloWebV2Page.jsx`)
3. Encapsular `qaway-landing.css` bajo `.qw-v2 .qaway-landing-root` (sin `:root` global) y sustituir los tokens naranja/índigo por `--qw2-*`.
4. Registrar ambas rutas con `lazy()` en `src/router/AppRouter.jsx` (`/v2/landings/inventario` y `/v2/landings/desarrollo-web`), fuera de `siteVisibility.js`.
