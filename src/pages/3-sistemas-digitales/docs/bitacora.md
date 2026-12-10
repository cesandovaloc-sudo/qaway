# Bitácora — 3-sistemas-digitales

## 2026-12-10 — Índice migrado a la web azul

**Resultado:** `/sistemas-digitales` sirve la página azul. `/v2/sistemas-digitales` redirige a la canónica. Las 7 subpáginas heredadas siguen en naranja dentro de `<Layout />`.

### Qué se hizo

1. `src/pages/14-web-v2/sistemas/SistemasDigitalesV2Page.jsx` → `src/pages/3-sistemas-digitales/SistemasDigitalesPage.jsx` (`git mv`, historia preservada) y el componente pasó de `SistemasDigitalesV2Page` a `SistemasDigitalesPage`.
2. El índice naranja anterior → `SistemasDigitalesPageLegacy.jsx`. `digital-presence.css` queda sin importar.
3. Los 3 imports del shell se reescribieron a alias absoluto (`@/pages/14-web-v2/shared/...`, `@/pages/14-web-v2/config/routes`).
4. `V2_ROUTES.sistemasDigitales` pasó de `'/v2/sistemas-digitales'` a `'/sistemas-digitales'`; el navbar azul ya marca el ítem activo en la URL canónica.
5. En `src/router/AppRouter.jsx`:
   - se eliminó el lazy `SistemasDigitalesV2Page`;
   - `/sistemas-digitales` se monta **top-level** con `renderPublicPathRoute('sistemasDigitales', …)`, fuera de `<Layout />`;
   - `/v2/sistemas-digitales` quedó como `<Navigate to="/sistemas-digitales" replace />`;
   - el `<Route>` del índice se retiró del grupo `<Layout />`; las 7 subpáginas siguen ahí.

### Decisión sobre las subpáginas

Las 7 subpáginas usan el navbar naranja, no están en `publicPathAllowList` ni en el sitemap y el índice azul no las enlaza (sus tarjetas van a `/hub/agentes` y a las landings del Hub). Se dejan intactas y accesibles por URL directa; 6 de 7 son stubs de ~1 KB. Retirarlas o rediseñarlas es una decisión aparte, no parte de esta migración.

### SEO

`publicPathAllowList`, `seoByPath['/sistemas-digitales']` y `sitemap.xml` ya cubrían la URL canónica: checklist §6 cerrado sin cambios.

### Validación

- `vite build --mode public`: exit 0.
- Dev server: `GET /sistemas-digitales` → 200; módulo `SistemasDigitalesPage.jsx` transformado (66 KB) → 200; `AppRouter.jsx` → 200.
