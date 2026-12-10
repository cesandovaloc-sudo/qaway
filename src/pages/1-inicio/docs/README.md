# 1-inicio — Página de Inicio

**Ruta:** `/` (canónica)
**Estado:** migrada a azul el 2026-12-10

## Propósito

Página principal del sitio. Presenta los tres pilares del negocio (Qaway Hub, Desarrollo Web & Landings, Proyectos) y capta leads mediante formulario conectado a Supabase (`leads`) con `contactoService`, más `MetaPixel` vía `trackLead`.

## Archivos

| Archivo | Rol |
|---|---|
| `InicioPage.jsx` | **Activo.** Home azul. Consume el shell compartido de `14-web-v2/shared`. |
| `InicioPageLegacy.jsx` | Home naranja congelada. Sin importar → Vite no la incluye en el bundle. |
| `InicioPageV3.jsx` | Variante naranja servida en `/inicio-v3`. Fuera del alcance de la home. |
| `inicio.css` | Estilos co-locados. Sólo lo importa `InicioPageLegacy.jsx`. |
| `docs/` | Esta documentación. |

## Dependencias del shell

La home **no** vive dentro de `<Layout />`: se monta como ruta top-level en `src/router/AppRouter.jsx` porque `WebV2Layout` trae su propio `NavbarV2` y `FooterV2`. Montarla dentro de `Layout` duplicaría navbar y footer.

Imports por alias absoluto (regla de `docs/17-Rediseno_Web_V2/4-Migracion_por_paginas.md` §2):

```js
import WebV2Layout from '@/pages/14-web-v2/shared/WebV2Layout'
import { WebH1, WebH2, WebLead } from '@/pages/14-web-v2/shared/WebTypography'
import { V2_ROUTES } from '@/pages/14-web-v2/config/routes'
```

## Estado del checklist de migración

| # | Punto | Estado |
|---|---|---|
| 1 | Archivo azul en `1-inicio/` con nombre canónico | Hecho |
| 2 | Imports a alias absoluto | Hecho |
| 3 | Naranja renombrada a `InicioPageLegacy.jsx`, CSS sin importar | Hecho |
| 4 | Router apunta al archivo canónico | Hecho |
| 5 | Independencia de `/v2` (`V2_ROUTES.home = '/'`) | Hecho |
| 6 | `publicPathAllowList` con `/` | Ya existía |
| 7 | `seoByPath['/']` con canonical real | Ya existía |
| 8 | `sitemap.xml` con `/` | Ya existía |

`/v2` quedó como redirect a `/` para no romper enlaces ya emitidos.

## Plan de copy pendiente

`docs/8-modulos/1-inicio/inicio-copy-plan-editable.md` — tabla de textos a ajustar (editar sólo la columna «Debe decir»).
