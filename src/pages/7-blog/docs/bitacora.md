# Bitácora — 7-blog

## 2026-12-10 — Blog migrado a la web azul

**Resultado:** `/blog`, `/blog/:category` y `/blog/articulo/:id` sirven la capa azul con `NavbarV2` + `FooterV2`. `/v2/blog*` redirige a la ruta canónica.

### Qué se hizo

1. `14-web-v2/blog/BlogV2Page.jsx` → `src/pages/7-blog/BlogPage.jsx` (`git mv`); componente renombrado a `BlogPage`.
2. `14-web-v2/blog/ArticleDetailV2Page.jsx` → `src/pages/7-blog/ArticleDetailPage.jsx`; ahora es una capa fina que monta `WebV2Layout` sobre `ArticleDetailPageLegacy`.
3. Los naranjas pasan a `BlogPageLegacy.jsx` y `ArticleDetailPageLegacy.jsx`.
4. **Extracción de datos:** el arreglo `articles` (líneas 68-199 del BlogPage naranja) se movió a `7-blog/data/articles.js`, junto con `visibleArticles`. Así el índice azul no arrastra el componente heredado. El detalle heredado pasó a importar `visibleArticles` desde `./data/articles` en vez de `./BlogPage`.
5. Imports del shell reescritos a alias absoluto (`@/pages/14-web-v2/shared/...`).
6. Los enlaces de las tarjetas del índice pasan de `/v2/blog/articulo/<id>` a `/blog/articulo/<id>` (ruta canónica). El detalle heredado ya enlazaba a `/blog/articulo/...`.
7. `V2_ROUTES.blog` pasa a `'/blog'`.
8. Router:
   - se eliminan los lazies `BlogV2Page` y `ArticleDetailV2Page`;
   - `/blog`, `/blog/articulo/:id` y `/blog/:category` se montan **top-level**, fuera de `<Layout />`;
   - se retiran las tres rutas del grupo `<Layout />`;
   - `/v2/blog*` queda con redirects que preservan `:id`, `:category` y query string (`V2BlogArticleRedirect`, `V2BlogCategoryRedirect`);
   - `/blog/articulo/:id` se declara antes que `/blog/:category` para que el ranking no lo confunda con categoría.

### SEO

- `publicPathAllowList` ya tenía `/blog` y `/blog/articulo/:id`; se añadió `/blog/:category` (antes sólo existía bajo `/v2`).
- `seoByPath['/blog']` y `sitemap.xml` ya cubrían índice y artículos.
- **Pendiente:** `RouteSeo` sigue devolviendo el `title` de la home en los detalles de artículo durante navegación SPA. El prerender de `dist/blog/articulo/` sí genera Open Graph real.

### Validación

- `npm run build`: exit 0 + prerender de 10 artículos.
- `oxlint` sobre los archivos nuevos (`BlogPage.jsx`, `ArticleDetailPage.jsx`, `data/articles.js`): 0 avisos. Los avisos restantes viven en los `*Legacy` y son deuda previa.
- Dev server: `/blog` y `/blog/articulo/<slug>` → 200; módulos `BlogPage.jsx` (39 KB), `ArticleDetailPage.jsx` (4 KB) y `data/articles.js` (27 KB) transformados sin error.

## 2026-12-10 — Retiro del borrador Google Calendar y tokens de color del blog

**Resultado:** el artículo `google-calendar-dominado-guia-productividad` ya no existe en datos, mapa de rutas, SEO ni sitemap. El blog usa solo tokens `--qw2-*`.

### Borrador retirado (5 sitios)

1. `src/pages/7-blog/data/articles.js`: se quitó el objeto del artículo y el import `qawayCalendarImage`, que solo usaba ese objeto. Quedan 6 artículos.
2. `src/config/routesRegistry.js`: se quitó la entrada "Artículo: Google Calendar Dominado".
3. `src/components/seo/RouteSeo.jsx`: se quitó su `seoByPath`.
4. `public/sitemap.xml`: se quitó su `<url>`.
5. `scripts/prerender-articles.mjs`: se quitó del respaldo estático.

La ruta `/blog/articulo/:id` se mantiene. Con el id retirado, el detalle muestra "Artículo no encontrado". Si el artículo sigue saliendo en el índice, viene de Supabase (`posts` o `blog_articles`): hay que borrarlo en la base, no en el código.

### Tokens de color

- `BlogPage.jsx`: los hex propios (`#71717a`, `#111111`, `#191918`, `#e4e4e7`, `#f8f9fc`, `#f4f6fa`, `#ebeff5`, `#52525b`) pasan a `var(--qw2-text-muted)`, `var(--qw2-text-primary)`, `var(--qw2-border-light)`, `var(--qw2-bg-light)`, `var(--qw2-surface-ice)`, `var(--qw2-surface-canvas)` y `var(--qw2-text-secondary)`.
- `ArticleDetailPageLegacy.jsx`: los naranjas del detalle (`#ff4b0b`, `#ff703d`, `#ff5a22`, `#e03d00`, `#fff9f6`, `#fff2eb`, `#ffe7d9`) y las clases `qaway-accent` pasan a `var(--qw2-primary)`, `var(--qw2-primary-hover)`, `var(--qw2-primary-soft)` y `var(--qw2-primary-ring)`. Los degradados naranjas quedan en relleno plano con el primario azul.
- Se conservan los colores de marca externos: WhatsApp `#25D366`, LinkedIn `#0A66C2`, Facebook `#1877F2`.
- `BlogPageLegacy.jsx` sigue en naranja: es la portada congelada, no está importada.

### Validación

- `npm run typecheck`: exit 0 (no cubre `.jsx`).
- `oxlint`: 0 errores. 16 avisos previos en `ArticleDetailPageLegacy.jsx` y 1 en `routesRegistry.js` (`Shield` sin usar), todos anteriores a este cambio.
- `node --check scripts/prerender-articles.mjs`: ok.
- Dev server: módulos del blog, `RouteSeo.jsx` y `routesRegistry.js` → 200. No se vio el blog en el navegador: falta confirmar el azul en el detalle y el estado "Artículo no encontrado".
