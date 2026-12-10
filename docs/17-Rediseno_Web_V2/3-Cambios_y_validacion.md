# 3. Cambios y Validación — Primer Ejercicio Web v2

**Fecha:** 2026-12-06

## Archivos creados / actualizados
- `src/pages/14-web-v2/shared/tokens.css` — tokens `--qw2-*` encapsulados bajo `.qw-v2`.
- `src/pages/14-web-v2/shared/WebV2Shell.jsx` — wrapper por composición.
- `src/pages/14-web-v2/landings/inventario/InventarioLandingV2Page.jsx` — copia v2 con tokens `--qw2-*`.
- `src/pages/14-web-v2/landings/desarrollo-web/DesarrolloWebV2Page.jsx`, `components/ExitIntentModal.jsx` y `styles/qaway-landing.css` — copia v2 encapsulada bajo `.qw-v2` con tokens `--qw2-*`.
- `src/router/AppRouter.jsx` — rutas `lazy()` `/v2/landings/inventario`, `/v2/landings/desarrollo-web`, `/v2/landings/gestor-proyectos`, `/v2/hub` y `/v2/proyectos`.
- `src/pages/14-web-v2/config/routes.js` — rutas canónicas y `V2_NAV_LINKS` centralizados fuera de `NavbarV2.jsx`.
- `src/pages/14-web-v2/shared/WebTypography.jsx` y `tokens.css` (`.qw2-h1`, `.qw2-h1--compact`, `.qw2-lead`) — fuente única de verdad tipográfica consumida por todas las vistas v2.
- `src/pages/14-web-v2/landings/gestor-proyectos/GestorProyectosLandingV2Page.jsx` — landing v2 por composición de props con estructura tipo Inventario y estética CSS de Desarrollo Web.
- `src/pages/14-web-v2/shared/NavbarV2.jsx`, `FooterV2.jsx`, `WebV2Layout.jsx`, `proyectos-v2.css` — encabezado único compartido para páginas v2 (`Qaway Hub`, `Proyectos`, `Inventario`, `Desarrollo Web`), pie y estilos encapsulados bajo `.qw-v2` con tokens azules `--qw2-*`.
- `src/pages/14-web-v2/hub/HubV2Page.jsx` y `src/pages/14-web-v2/proyectos/ProyectosV2Page.jsx` — copias v2 compuestas con `<WebV2Layout>`.

## Validación
- Barrido en `src/pages/14-web-v2/`: 0 ocurrencias de `#ff4b0b`, `#fd5605`, `#cc3c09`, `#fff2eb`, `#6161ff`, `#4b4be8` y `:root`.
- `npm run typecheck`: **OK** (código `0`, `tsc --noEmit -p tsconfig.json && tsc --noEmit -p tsconfig.crm.json`).
