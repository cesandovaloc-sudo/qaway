# Blog

Carpeta del blog público: índice (`/blog`), categorías (`/blog/:category`) y detalle de artículo (`/blog/articulo/:id`).

## Archivos

| Archivo | Rol |
|---|---|
| `BlogPage.jsx` | **Activo.** Índice azul (buscador, filtros, grilla). Monta `WebV2Layout`. |
| `ArticleDetailPage.jsx` | **Activo.** Capa azul: monta `WebV2Layout` y renderiza `ArticleDetailPageLegacy`. |
| `data/articles.js` | Fallback local de artículos + `visibleArticles`. Fuente única de datos. |
| `BlogPageLegacy.jsx` | Índice naranja congelado. Sin importar. |
| `ArticleDetailPageLegacy.jsx` | Detalle naranja, todavía en uso **envuelto** por la capa azul. |
| `2026-08-26_Habilidades/` | Assets de artículos. |

## Por qué `data/articles.js`

El índice azul necesita el fallback local de artículos. Antes lo importaba de `BlogPage.jsx`, lo que arrastraba el componente naranja completo (31 KB, framer-motion, iconos). Al extraer los datos:

- el índice azul no depende del componente heredado;
- `visibleArticles` (filtro por `public` y `isPublicSiteMode`) vive en un solo lugar;
- el detalle heredado también lo consume desde aquí.

La carpeta `data/` está excluida del escáner de `src/config/routesRegistry.js` (`!/src/pages/**/data/**`).

## Shell

Índice y detalle se montan **top-level** en `src/router/AppRouter.jsx`, fuera de `<Layout />`, porque `WebV2Layout` ya trae `NavbarV2` + `FooterV2`. `/v2/blog*` queda como redirect a la ruta canónica.

## Lógica de destacados

Los artículos destacados no dependen de la posición dentro del arreglo. Cada artículo define su metadata en `data/articles.js`:

- `featured`: marca un artículo como destacado principal.
- `featured.order`: orden en el bloque `Pilares destacados`.
- `featured.label`: etiqueta editorial.
- `featured.icon`: `trending`, `book` o `target`.
- `homeSection`: bloque de portada (`featured` / `more`).
- `publishedAt`: fecha ISO para ordenar.

**Regla operativa:** para destacar un artículo se edita el objeto dentro de `articles` (en `data/articles.js`), nunca el JSX.

```js
featured: {
  order: 1,
  label: 'Destacado',
  icon: 'trending'
}
```

Para quitarlo de destacados: elimina `featured` y deja `homeSection: 'more'`.

## Deuda conocida

- `ArticleDetailPageLegacy.jsx` sigue aportando el contenido del detalle. La migración del blog no está cerrada hasta que ese detalle tenga versión azul propia.
- `RouteSeo` no resuelve `title`/`description` por artículo en navegación SPA (cae al `title` de la home). El prerender de `dist/blog/articulo/` sí escribe Open Graph real para crawlers.
