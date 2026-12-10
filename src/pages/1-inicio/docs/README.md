# 1-inicio — Página de Inicio

**Ruta:** `/`
**Estado:** naranja en producción · migración a azul pendiente

## Propósito

Página principal del sitio. Presenta los tres pilares del negocio (Qaway Hub, Desarrollo Web & Landings, Proyectos) y capta leads mediante formulario conectado a Supabase (`leads`) con `contactoService`, más `MetaPixel` vía `trackLead`.

## Archivos

| Archivo | Rol |
|---|---|
| `InicioPage.jsx` | Página actual (naranja). Usa `useSetNavbarVariant` del `Navbar` clásico. |
| `inicio.css` | Estilos co-locados. Sólo lo importa `InicioPage.jsx`. |

## Migración a azul (pendiente)

Según `docs/17-Rediseno_Web_V2/4-Migracion_por_paginas.md`:

1. `14-web-v2/home/HomeV2Page.jsx` pasa a `InicioPage.jsx` (nombre canónico).
2. La naranja actual se renombra a `InicioPageLegacy.jsx` y su CSS deja de importarse.
3. Imports a alias absoluto: `@/pages/14-web-v2/shared/WebV2Layout`, `.../shared/WebTypography`, `.../config/routes`.
4. Checklist SEO de 8 puntos: `siteVisibility`, `RouteSeo`, `sitemap.xml`, redirect `/v2` → `/`.

**Riesgo conocido:** `index.css` define la marca global en naranja (`--color-qaway-accent`, `--color-primary-*`). La página azul no debe consumir esos tokens.

## Plan de copy pendiente

`docs/8-modulos/1-inicio/inicio-copy-plan-editable.md` — tabla de textos a ajustar (editar sólo la columna «Debe decir»).
