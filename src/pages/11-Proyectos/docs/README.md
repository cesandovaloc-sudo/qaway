# 11-Proyectos — Proyectos

**Ruta:** `/proyectos` (canónica)
**Estado:** índice migrado a azul el 2026-12-10. Detalles de proyecto en naranja.

## Propósito

Portafolio: hero con carrusel de proyectos, logos de marcas, grilla filtrable (Supabase o fallback local) y tarjetas de servicios. Cada tarjeta abre un detalle de proyecto.

## Archivos

| Archivo | Rol |
|---|---|
| `ProyectosPage.jsx` | **Activo.** Índice azul (ex `14-web-v2/proyectos/ProyectosV2Page.jsx`). |
| `ProyectosPageLegacy.jsx` | Índice naranja congelado. Sin importar. |
| `ProyectosPageV2.jsx` | Variante naranja que sigue servida en `/proyectos-v2`. Fuera del alcance. |
| `proyectos.css` | Estilos del índice naranja. Sin importar. |
| `1-Estudio/`, `2-Sistemas-digitales/` | Assets y material de los proyectos (mockups, showcases). |

## Assets

El índice azul importa mockups de dos fuentes:

- `src/pages/11-Proyectos/2-Sistemas-digitales/3-Webs-y-landings/...` (mockups Vallet, Aurea, Dental, EPC).
- `src/pages/8-landings/8-desarollo web/assets/` (Hero-2, Sitios-Web).
- Imágenes públicas `/assets/pages/2-estudio/` y `/assets/pages/3-sistemas-digitales/`.

## Router y shell

Igual que la home: `WebV2Layout` trae `NavbarV2` + `FooterV2`, así que `/proyectos` se monta **top-level** en `src/router/AppRouter.jsx`, fuera de `<Layout />`. Los detalles (`/proyectos/horizonte`, `/proyectos/vallet`, `/proyectos/aurea-skincare`, …) siguen dentro de `<Layout />`.

`/v2/proyectos` redirige a `/proyectos`.

## Checklist de migración (`§6`)

| # | Punto | Estado |
|---|---|---|
| 1 | Archivo azul en `11-Proyectos/` con nombre canónico | Hecho |
| 2 | Imports a alias absoluto | Hecho |
| 3 | Naranja renombrada a `ProyectosPageLegacy.jsx` | Hecho |
| 4 | Router apunta al archivo canónico | Hecho |
| 5 | `V2_ROUTES.proyectos = '/proyectos'` | Hecho |
| 6 | `publicPathAllowList` con `/proyectos` | Ya existía |
| 7 | `seoByPath['/proyectos']` con title/description/OG | Ya existía |
| 8 | `sitemap.xml` con `/proyectos` | **Añadido** (no estaba) |

## Notas

- El índice oculta la tarjeta de Estudio si `routeVisibility.estudio` está desactivado (`isRouteEnabled('estudio')` en el render). Correcto para modo público.
- Los detalles de proyecto no están en `publicPathAllowList` salvo Aurea, Panadería y Vallet; el resto redirige a `/` en modo público.
