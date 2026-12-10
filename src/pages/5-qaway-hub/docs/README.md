# 5-qaway-hub — Qaway Hub

**Ruta:** `/hub` (canónica)
**Estado:** portada del Hub migrada a azul el 2026-12-10. Las apps internas (`/hub/<módulo>`) siguen en naranja.

## Propósito

`/hub` es el catálogo público de módulos: hero con buscador, filtro por pilar, tarjetas con preview y gráfico de acceso. Cada tarjeta enlaza a la app correspondiente (`/hub/agentes`, `/hub/inventario`, `/hub/crm`, …).

## Archivos

| Archivo | Rol |
|---|---|
| `HubPage.jsx` | **Activo.** Portada azul (ex `14-web-v2/hub/HubV2Page.jsx`). |
| `HubPageLegacy.jsx` | Portada naranja congelada. Sin importar. |
| `0-panel/`, `1-crm/`, `2-agentes/`, `3-academy/`, … | Apps internas del Hub. Fuera del alcance de esta migración. |

## Router y shell

`WebV2Layout` trae `NavbarV2` + `FooterV2`, así que `/hub` se monta **top-level** en `src/router/AppRouter.jsx`, fuera de `<Layout />`. Las apps del Hub siguen dentro de `<Layout />`, sin cambios.

`/v2/hub` y `/v2/hub-gp` redirigen a `/hub`. El prop `themeClass` (`qw-v2--gp`) queda sin uso: HubGP era una variante visual de la URL antigua.

## Checklist de migración (`docs/17-Rediseno_Web_V2/4-Migracion_por_paginas.md` §6)

| # | Punto | Estado |
|---|---|---|
| 1 | Archivo azul en `5-qaway-hub/` con nombre canónico | Hecho |
| 2 | Imports a alias absoluto `@/pages/14-web-v2/...` | Hecho |
| 3 | Naranja renombrada a `HubPageLegacy.jsx` | Hecho |
| 4 | Router apunta al archivo canónico | Hecho |
| 5 | `V2_ROUTES.hub = '/hub'` | Hecho |
| 6 | `publicPathAllowList` con `/hub` | Ya existía |
| 7 | `seoByPath['/hub']` con title/description/OG | Ya existía |
| 8 | `sitemap.xml` con `/hub` | **Añadido** (no estaba) |

## Notas

- En modo público (`isPublicSiteMode`) sólo se muestran los módulos con `published: true`; el resto queda oculto sin tocar la configuración de cada app.
- El bloque final "Domina el ecosistema Qaway Hub" enlaza a Academy en modo local y a WhatsApp en modo público, porque `routeVisibility.academy = false`.
