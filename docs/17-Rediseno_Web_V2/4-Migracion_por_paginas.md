# 4. Migración de la Web Pública: Naranja → Azul

**Fecha:** 2026-12-10
**Iniciativa:** `docs/17-Rediseno_Web_V2/` (registrada como #5 en `docs/0-INDICE-Y-BITACORA.md`)
**Alcance:** páginas estáticas de `src/pages/` (no las apps del Hub ni Academy)
**Estrategia:** por página, una a la vez. Sin migración masiva.

---

## 1. Decisión de estructura: "planteamiento dos"

La versión azul **no vive en una carpeta espejo**. Cada página azul se incorpora **dentro de la carpeta de su sección**, reemplazando a la naranja:

```
src/pages/1-inicio/
  InicioPage.jsx            ← NUEVA (azul), nombre canónico
  InicioPageLegacy.jsx      ← naranja congelada, sin importar
  inicio.css                ← sólo la importa la Legacy
```

### Alternativa descartada

Crear `src/pages/1-qawaynaranja/` y `src/pages/2-qawayazul/` como carpetas padre. Rechazada porque movería ~174.400 archivos (`5-qaway-hub` 161.240 + `11-Proyectos` 13.017), rompería imports `@/pages/...` y las rutas relativas de assets internas de esas apps, y volvería ilegible el diff con el working tree sucio.

### Por qué funciona

Los datos que lo respaldan (medidos el 2026-12-10):

- `src/pages/14-web-v2/` tiene **0** ocurrencias de `--color-qaway-accent`, `primary-*` o `#fe6612`.
- Sólo **1 archivo fuera** de `14-web-v2` la importa: `src/router/AppRouter.jsx`.
- El control visual nace de una única cadena: `WebV2Layout → WebV2Shell → <div className="qw-v2"> → tokens.css`.

---

## 2. Regla del shell: importar siempre por alias absoluto

`14-web-v2/shared/` **es la fuente única del shell** (navbar, footer, tokens, tipografía). No se mueve.

Al sacar una página de `14-web-v2/<area>/` hacia `src/pages/<seccion>/`, sus imports relativos se rompen (`../shared/WebV2Layout`, `../config/routes`, `../landings/.../assets`).

**Prohibido** resolverlo con `../../14-web-v2/shared/...`. Se usa el alias:

```js
import WebV2Layout from '@/pages/14-web-v2/shared/WebV2Layout'
import { WebH1, WebH2, WebLead } from '@/pages/14-web-v2/shared/WebTypography'
import { V2_ROUTES } from '@/pages/14-web-v2/config/routes'
```

Así el shell manda desde arriba aunque viva físicamente ahí. Si más adelante se traslada a `src/web/shared/`, se actualiza un solo patrón de import.

---

## 3. Regla de color: el naranja se fuga por `index.css`, no por las páginas

La causa real de que el naranja "nunca se pudiera controlar":

`src/index.css` declara la marca global en naranja en `:root` + `@theme`:

- `--color-qaway-accent: #fe6612`
- `--color-primary-50…900`

Todo lo que use `bg-primary-500`, `text-qaway-accent` o herede de `:root` sale naranja sin importar la página. Los tokens azules, en cambio, viven encapsulados bajo `.qw-v2` en `14-web-v2/shared/tokens.css`.

**Regla obligatoria:** ninguna página pública nueva usa tokens globales de marca. Sólo `.qw-v2`.

**Validación (pre-commit):** falla si aparece `qaway-accent`, `primary-[0-9]{2,3}` o `#fe6612` fuera de archivos `*Legacy`.

---

## 4. Convención de archivos heredados

- El archivo naranja se renombra con sufijo **`Legacy`** (`InicioPageLegacy.jsx`). No se borra al migrar.
- Su CSS co-locado (`inicio.css`) queda huérfano al no importarse → Vite deja de incluirlo en el bundle. Ese es el mecanismo que hoy no ocurre y por el que el naranja reaparecía.
- Se retira cuando la versión azul lleve tiempo estable en producción.

---

## 5. Mapa de migración por sección

| Sección | Carpeta naranja | Página azul de origen | Estado |
|---|---|---|---|
| Inicio | `1-inicio/` | `14-web-v2/home/HomeV2Page.jsx` | **[MIGRADO] 2026-12-10** |
| Estudio | `2-estudio/` | — (por crear) | **Fuera de la web pública** (`routeVisibility.estudio = false`) |
| Sistemas Digitales | `3-sistemas-digitales/` | `14-web-v2/sistemas/` | **[MIGRADO] 2026-12-10** (índice; 7 subpáginas heredadas) |
| Recursos | `6-recursos/` | — (por crear) | **Fuera de la web pública** (`routeVisibility.recursos = false`) |
| Blog | `7-blog/` | `14-web-v2/blog/` | **[MIGRADO] 2026-12-10** (detalle azul sobre `ArticleDetailPageLegacy`) |
| Landings | `8-landings/` | `14-web-v2/landings/` | **Uno a uno** (ver §7) |
| Academy | `4-academy/` | `14-web-v2/academy/` | App — al final |
| Qaway Hub | `5-qaway-hub/` | `14-web-v2/hub/` | **[MIGRADO] 2026-12-10** (portada; apps del Hub sin tocar) |
| Proyectos | `11-Proyectos/` | `14-web-v2/proyectos/` | **[MIGRADO] 2026-12-10** (índice; detalles heredados) |

**Prioridad real:** el orden lo marca `V2_NAV_LINKS` de `14-web-v2/config/routes.js`, no la numeración de carpetas. El navbar azul enlaza **Sistemas Digitales, Proyectos, Qaway Hub, Academy y Blog**. `Estudio` y `Recursos` no están en el navbar azul y además están desactivados en modo público, así que no bloquean el rediseño: son decisión de producto, no de migración.

`LandingsPage.jsx` (`/landings`) **no se migra**: es un índice de 6 tarjetas de taxonomía con las 6 rutas en `path: '#'`. Se retira (redirect 301). No es una landing.

---

## 6. Checklist obligatorio por página

Cada página que pase a azul cierra estos 8 puntos en el mismo commit:

1. Archivo azul movido a `src/pages/<seccion>/` con nombre canónico (`<Seccion>Page.jsx`).
2. Imports reescritos a alias absoluto `@/pages/14-web-v2/...`.
3. Naranja renombrado a `<Seccion>PageLegacy.jsx`; su CSS deja de importarse.
4. Router (`src/router/AppRouter.jsx`) apunta al archivo canónico.
5. `V2_ROUTES` / `NavbarV2`: la página ya no depende de que su URL empiece por `/v2`.
6. `src/config/siteVisibility.js`: entrada en `publicPathAllowList` con la URL canónica.
7. `src/components/seo/RouteSeo.jsx`: entrada en `seoByPath` con canonical, title y description reales (hoy todo lo de v2 cae a canonical `/`).
8. `public/sitemap.xml`: URL canónica añadida.

**Sin el punto 5–8, el rediseño sale pero se pierde la indexación de esa URL.**

---

## 7. Landings: una a una

Cada landing es una unidad cerrada (oferta + secciones + aliases + canonical) y se documenta en su propio `src/pages/8-landings/<slug>/docs/`.

Estado de los gemelos azules (medido 2026-12-10):

| Landing | Naranja | Azul | Situación |
|---|---|---|---|
| Desarrollo Web | `8-landings/8-desarollo web/` | `14-web-v2/landings/desarrollo-web/` | **Gemelo existente** |
| Inventario | `8-landings/0-hub/3-inventario/` | `14-web-v2/landings/inventario/` | **Gemelo existente** |
| Gestor de Proyectos | — | `14-web-v2/landings/gestor-proyectos/` | Sólo existe azul |
| Sistema de contenido Notion | `1-sistema-contenido-notion/` | — | Sin gemelo |
| Identidad visual | `2-identidad-visual/` | — | Sin gemelo |
| Contable | `3-contable/` | — | Sin gemelo |
| Restauración fotográfica | `4-restauracion-fotografica/` | — | Sin gemelo |
| Fotografía LinkedIn | `5-fotografia-linkedin/` | — | Sin gemelo |
| Restauración fotográfica 2 | `6-restauracion-fotografica2/` | — | Sin gemelo |
| Jessica Ramírez | `9-jessica-ramirez/` + `public/landings/` | — | HTML estático duplicado |
| Valeria Mendoza | `10-valeria-mendoza/` + `public/landings/` | — | HTML estático duplicado |

**Pendiente de decisión del usuario:** cuáles de las 6 landings sin gemelo son oferta viva (se migran) y cuáles son demos de portafolio (no se tocan).

### Bug detectado — corregir junto con la landing de Desarrollo Web

- Cinco rutas naranjas apuntan al mismo componente: `/landings/desarrollo-web`, `-superpower`, `-hostinger`, `-desarrollo-web-hostinger`, `-desarrollo-web-qaway`.
- `DesarrolloWebV2Page.jsx` declara `canonical` a `https://www.qawaylab.com/landings/desarrollo-web-qaway`.
- `publicPathAllowList` **no incluye** `/landings/desarrollo-web-qaway`.

Resultado: el canonical de la página azul apunta a una URL que la propia configuración no declara publicable. Se resuelve decidiendo la URL canónica definitiva y aplicando redirects en las demás.

---

## 8. Riesgos abiertos

- **Working tree sucio:** 102 archivos modificados sin commit (medido 2026-12-10). Cualquier reordenamiento debe hacerse con el árbol limpio o en commit aislado.
- **Doble shell vivo:** conviven `Layout` + `Navbar` (naranja) y `WebV2Layout` + `NavbarV2` (azul). Mientras existan los dos, cada página migrada debe entrar por el azul sin arrastrar el `Layout` global.
- **`NavbarV2.jsx` (18 KB)** compara `pathname` contra `/v2/...`. Si una página pasa a ruta canónica, la comparación falla en silencio (sin error, sólo deja de marcar el ítem activo).
- **Assets pesados:** `hero-showcase-front.png` (6.2 MB) y `Hero-1.png` (1.3 MB) en `14-web-v2/landings/desarrollo-web/assets/`. Revisar antes de publicar la landing.
- **Detalle de blog reutiliza el componente naranja:** `7-blog/ArticleDetailPage.jsx` es una capa azul que monta `7-blog/ArticleDetailPageLegacy.jsx`. La migración del blog no está completa hasta que ese detalle sea propio.
- **SEO de artículo en SPA:** `RouteSeo` no resuelve `title`/`description` por artículo; en navegación cliente cae al `title` de la home. El prerender de `dist/blog/articulo/` sí escribe Open Graph real.
- **Sitemap anuncia URLs desactivadas:** `public/sitemap.xml` lista `/estudio`, `/recursos`, `/recursos/ebooks/google-calendar-dominado` y `/recursos/primeros-flujos-ia`, pero `routeVisibility.estudio` y `routeVisibility.recursos` son `false` en modo público: esas URLs redirigen a `/`. Es deuda de configuración previa; decidir si se reactivan o se retiran del sitemap.

---

## 9. Historial

- **2026-12-10 — Portada del Hub migrada.** Quinto bloque, con alcance recortado por decisión del usuario (no se tocan Academy, apps del Hub ni landings):
  - `14-web-v2/hub/HubV2Page.jsx` → `5-qaway-hub/HubPage.jsx`; la naranja → `HubPageLegacy.jsx`.
  - `V2_ROUTES.hub` pasa a `/hub`; `/v2/hub` y `/v2/hub-gp` redirigen.
  - `/hub` se monta top-level, fuera de `<Layout />`; las apps `/hub/<módulo>` siguen dentro del Layout clásico.
  - `/hub` **no estaba en `sitemap.xml`**: se añadió (prioridad 0.9). Allowlist y `seoByPath` ya lo cubrían.
  - Detalle en `src/pages/5-qaway-hub/docs/`.
- **2026-12-10 — Proyectos migrado.** Cuarto bloque:
  - `14-web-v2/proyectos/ProyectosV2Page.jsx` → `11-Proyectos/ProyectosPage.jsx`; la naranja → `ProyectosPageLegacy.jsx`.
  - `V2_ROUTES.proyectos` pasa a `/proyectos`; `/v2/proyectos` redirige.
  - El índice se monta top-level, fuera de `<Layout />`; los detalles de proyecto siguen en el Layout clásico.
  - `/proyectos` **no estaba en `sitemap.xml`**: se añadió (prioridad 0.9). Allowlist y `seoByPath` ya lo cubrían.
- **2026-12-10 — Blog migrado.** Tercer bloque:
  - `14-web-v2/blog/BlogV2Page.jsx` → `7-blog/BlogPage.jsx`; `ArticleDetailV2Page.jsx` → `7-blog/ArticleDetailPage.jsx` (capa azul sobre `ArticleDetailPageLegacy`).
  - Datos extraídos a `7-blog/data/articles.js` (`articles` + `visibleArticles`) para que el índice azul no arrastre el componente naranja.
  - `V2_ROUTES.blog` pasa a `/blog`; `/v2/blog*` redirige conservando `:id`, `:category` y query string.
  - Índice y detalle se montan top-level, fuera de `<Layout />`; `/blog/:category` se añade a `publicPathAllowList`.
  - Deuda: el detalle sigue usando el cuerpo heredado y `RouteSeo` no da title por artículo en SPA.
- **2026-12-10 — Sistemas Digitales migrado.** Segundo bloque del planteamiento dos:
  - `14-web-v2/sistemas/SistemasDigitalesV2Page.jsx` → `src/pages/3-sistemas-digitales/SistemasDigitalesPage.jsx`; la naranja → `SistemasDigitalesPageLegacy.jsx`.
  - `V2_ROUTES.sistemasDigitales` pasa a `/sistemas-digitales`; `/v2/sistemas-digitales` redirige.
  - El índice se monta top-level (fuera de `<Layout />`); sus 7 subpáginas heredadas siguen dentro del `<Layout />` naranja, sin enlazar y fuera del sitemap.
  - Se documenta que `Estudio` y `Recursos` están **desactivados en modo público** y no forman parte del navbar azul: no bloquean la migración.
  - SEO: allowlist, `seoByPath` y sitemap ya cubrían la URL. Build en verde.
- **2026-12-10 — Home migrada.** Se aplica el planteamiento dos a `1-inicio`:
  - `14-web-v2/home/HomeV2Page.jsx` → `src/pages/1-inicio/InicioPage.jsx` (nombre canónico, componente renombrado a `InicioPage`).
  - La naranja (`InicioPage.jsx` anterior) → `InicioPageLegacy.jsx`; su `inicio.css` queda sin importar.
  - 6 imports relativos reescritos a alias absoluto `@/pages/14-web-v2/...`.
  - `V2_ROUTES.home` pasa de `/v2` a `/`.
  - Router: se elimina el lazy `HomeV2Page`; `/` se monta **top-level** (fuera de `<Layout />`) para no duplicar navbar/footer; `/v2` redirige a `/`.
  - SEO: `publicPathAllowList`, `seoByPath['/']` y `sitemap.xml` ya cubrían `/`; no requirieron cambio.
  - Se destraba `npm run build`: el escáner de `routesRegistry.js` excluye `z-gestor-proyectos-eliminar/` y `**/imagen-diseño/**`, dos carpetas de deuda que rompían el bundle por imports sin resolver.
  - Validación: `npm run build` completo en verde (incluye prerender de 10 artículos); dev server transforma `InicioPage.jsx` y `AppRouter.jsx` con HTTP 200.
- **2026-12-10 — Se define la estrategia por página (planteamiento dos)**, la regla del shell por alias, la convención `Legacy` y el checklist SEO de 8 puntos. Se documenta el bug de canonical de Desarrollo Web.
