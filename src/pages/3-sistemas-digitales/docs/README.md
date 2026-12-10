# 3-sistemas-digitales — Sistemas Digitales

**Ruta:** `/sistemas-digitales` (canónica)
**Estado:** índice migrado a azul el 2026-12-10. Subpáginas heredadas en naranja.

## Propósito

Página madre de la oferta de sistemas: explica la arquitectura modular (automatización, canales, web, CRM/datos, agentes IA, operación interna) y capta diagnósticos con formulario conectado a `leads` (Supabase) + `contactoService` + Meta Pixel.

## Archivos

| Archivo | Rol |
|---|---|
| `SistemasDigitalesPage.jsx` | **Activo.** Índice azul. Consume el shell de `14-web-v2/shared`. |
| `SistemasDigitalesPageLegacy.jsx` | Índice naranja congelado. Sin importar. |
| `digital-presence.css` | Estilos co-locados del índice naranja. Sin importar. |
| `1-automatizacion/` … `7-estrategia-digital/` | Subpáginas heredadas (naranja/negro). Ver «Subpáginas» abajo. |

## Dependencias del shell

Igual que la home: el índice azul trae `NavbarV2` + `FooterV2`, por eso se monta **top-level** en `src/router/AppRouter.jsx`, fuera de `<Layout />`.

Imports por alias absoluto (`docs/17-Rediseno_Web_V2/4-Migracion_por_paginas.md` §2):

```js
import WebV2Layout from '@/pages/14-web-v2/shared/WebV2Layout'
import { WebH1, WebH2, WebLead } from '@/pages/14-web-v2/shared/WebTypography'
import { V2_ROUTES } from '@/pages/14-web-v2/config/routes'
```

## Subpáginas heredadas

`3-sistemas-digitales/{1..7}-*/` siguen en `<Layout />` (navbar naranja). Estado real:

- `1-automatizacion/AutomatizacionPage.jsx` (37 KB): página sustantiva.
- `2-canales-digitales` … `7-estrategia-digital` (6 archivos): stubs de ~1 KB, diseño negro con acento naranja, sólo título, entradilla y enlace de vuelta.

Ninguna está en `publicPathAllowList` ni en `sitemap.xml`, así que no son URLs públicas indexables. El índice azul no las enlaza: sus tarjetas mandan a destinos vivos (`/hub/agentes`, landings de Hub). Quedan accesibles por URL directa hasta que se decida retirarlas o rediseñarlas.

## Checklist de migración (`§6`)

| # | Punto | Estado |
|---|---|---|
| 1 | Archivo azul en `3-sistemas-digitales/` con nombre canónico | Hecho |
| 2 | Imports a alias absoluto | Hecho |
| 3 | Naranja renombrada a `SistemasDigitalesPageLegacy.jsx` | Hecho |
| 4 | Router apunta al archivo canónico | Hecho |
| 5 | `V2_ROUTES.sistemasDigitales = '/sistemas-digitales'` | Hecho |
| 6 | `publicPathAllowList` con `/sistemas-digitales` | Ya existía |
| 7 | `seoByPath['/sistemas-digitales']` con title/description/OG | Ya existía |
| 8 | `sitemap.xml` con `/sistemas-digitales` | Ya existía |

`/v2/sistemas-digitales` queda como redirect a `/sistemas-digitales`.
