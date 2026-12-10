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
