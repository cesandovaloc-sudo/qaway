# Bitácora — 5-qaway-hub

## 2026-12-10 — Portada del Hub migrada a la web azul

**Resultado:** `/hub` sirve la portada azul con `NavbarV2` + `FooterV2`. `/v2/hub` y `/v2/hub-gp` redirigen a `/hub`. Las apps del Hub no se tocaron.

### Qué se hizo

1. `14-web-v2/hub/HubV2Page.jsx` → `src/pages/5-qaway-hub/HubPage.jsx` (`mv`); componente renombrado a `HubPage` (`HubV2Content` → `HubPageContent`).
2. La portada naranja `HubPage.jsx` → `HubPageLegacy.jsx`. Sin importar.
3. Cuatro imports del shell reescritos a alias absoluto (`@/pages/14-web-v2/shared/NavbarV2`, `proyectos-v2.css`, `WebV2Layout`, `WebTypography`).
4. `V2_ROUTES.hub` pasa de `/v2/hub` a `/hub`; `hubGp` también apunta a `/hub` porque HubGP era la misma portada con otro tema.
5. Router:
   - se elimina el lazy `HubV2Page`;
   - `/hub` se monta **top-level**, fuera de `<Layout />`, con `renderPublicPathRoute('hub', '/hub', <HubPage />)`;
   - se retira la ruta `hub` del grupo `<Layout />`;
   - `/v2/hub` y `/v2/hub-gp` quedan como redirects a `/hub`.
6. Imports del propio archivo: `@/data/navigation` y `@/config/siteVisibility` ya eran alias y no cambian.

### SEO

- `publicPathAllowList` ya tenía `/hub`.
- `seoByPath['/hub']` ya tenía title, description y `og/hub.png`.
- `sitemap.xml` **no tenía** `/hub`: se añadió con prioridad 0.9 y `lastmod` 2026-12-10.

### Validación

- `npm run typecheck`: exit 0. Ojo: `tsconfig.json` sólo incluye `src/contracts`, `src/integrations/academy` y `src/features/academy-catalog`, así que este comando **no** revisa los `.jsx` de páginas. La verificación real fue por lectura: cada import nuevo resuelve a un archivo existente y `HubPage` exporta `default`.
- Sin `build` (no autorizado en esta sesión). La página no se abrió en el navegador: falta confirmar visualmente `/hub`.

### Ajuste: color del loader global

El anillo de carga (`RouteLoading` en `src/router/RouteSuspense.jsx`) seguía en naranja `#ff4b0b`. Se cambió a azul `#0057ff`, el primario de `14-web-v2/shared/tokens.css`. El componente es compartido: también se ve en las apps del Hub y en el guard de acceso, pero es solo el indicador de carga, no el tema de la app.

### Fuera de alcance (por decisión del usuario)

- Apps del Hub (`/hub/agentes`, `/hub/inventario`, `/hub/crm`, …): siguen en naranja.
- Academy (`/v2/academy`, `/academy`): no se toca; sigue desactivada en modo público.
- Landings (`8-landings/`, `14-web-v2/landings/`): no se tocan.

## 2026-12-17 — Endurecimiento de seguridad `core_tenants` / `storage.objects` y CSS Scoped (`8-inventario`)

- `ad8bf3ea`: migración `20261217180000_core_tenants_and_logos_rls_hardening.sql` (`trg_core_tenants_protect_sensitive_cols` y RLS por `tenant_id`/rol en `resources/logos/*`).
- `72e7eb4d`: `8-inventario` migrado a `scopeRef` en `BrandingContext.tsx` y `.liq-app` en `LiquidationsPanel.css`.
- `c40d859a`: migración `20261217190000_storage_other_policies_hardening.sql` (`acad_covers` y `acad_resources`).

## 2026-12-18 — Cierre de CSS Scoped, `products` path, `.gitignore` de credenciales y doc `3-...`

- Verificado estado real en Supabase (`qrusdsqgygfolxfrafyd`) y código.
- Eliminado fallback `|| document.documentElement` en `8-inventario/src/components/header/Header.tsx`.
- Eliminadas las 8 ocurrencias de `font-mono` en `8-inventario/src/components/settings/BrandingSettings.tsx`.
- `8-inventario/src/services/aiSuggestionService.ts`: subida en bucket `products` ahora antepone `<tenant_id>/` (resolviendo `get_auth_tenant_id()` si no se pasa `tenantId`).
- Encapsulados `qaway-mascota-react` (`.mascota-v1`) y `qaway-creative-studio-react` (`.creative-studio-v1`).
- Completado `src/pages/5-qaway-hub/docs/.gitignore` con filtros de credenciales y creada carpeta `3-Endurecimiento_seguridad_branding_y_scoped/`.
