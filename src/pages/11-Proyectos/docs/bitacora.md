# Bitácora — 11-Proyectos

## 2026-12-10 — Índice de Proyectos migrado a la web azul

**Resultado:** `/proyectos` sirve el portafolio azul con `NavbarV2` + `FooterV2`. `/v2/proyectos` redirige a la canónica.

### Qué se hizo

1. `14-web-v2/proyectos/ProyectosV2Page.jsx` → `src/pages/11-Proyectos/ProyectosPage.jsx` (`git mv`); componente renombrado a `ProyectosPage`.
2. El índice naranja anterior → `ProyectosPageLegacy.jsx`. `proyectos.css` queda sin importar.
3. Imports reescritos a alias absoluto: `@/pages/14-web-v2/shared/WebV2Layout`, `.../WebTypography`, `.../NavbarV2`, `.../proyectos-v2.css`.
4. `V2_ROUTES.proyectos` pasa de `'/v2/proyectos'` a `'/proyectos'`.
5. Router:
   - se elimina el lazy `ProyectosV2Page`;
   - `/proyectos` se monta **top-level** con `renderPublicPathRoute('proyectos', …)`, fuera de `<Layout />`;
   - `/v2/proyectos` queda como `<Navigate to="/proyectos" replace />`;
   - se retira el `<Route path="proyectos">` del grupo `<Layout />`; los detalles de proyecto permanecen ahí en naranja.

### SEO

- `publicPathAllowList` y `seoByPath['/proyectos']` ya cubrían la URL.
- **`/proyectos` no estaba en `sitemap.xml`**: se añadió con prioridad 0.9.

### Validación

- `npm run build`: exit 0 + prerender de 10 artículos.
- `oxlint` sobre `ProyectosPage.jsx`: sólo avisos heredados del archivo azul (`AnimatePresence` sin usar, `useHeroCarousel` sin usar, bloque `{false && …}` intencional de la sección de videos).
- Dev server: `GET /proyectos` → 200; módulo `ProyectosPage.jsx` transformado (116 KB) → 200; `sitemap.xml` → 200 con la nueva entrada.
- Assets verificados en `public/assets/pages/2-estudio/` y `/3-sistemas-digitales/`, y los videos de `/assets/horizonte/` y `/assets/pages/2-estudio/`.
