# 3. Cambios y validación

**Fecha:** 2026-12-18  
**Estado de migraciones previas:**
- `supabase/migrations/20261217180000_core_tenants_and_logos_rls_hardening.sql` — **[EJECUTADO Y VALIDADO]** en Supabase (`qrusdsqgygfolxfrafyd`).
- `supabase/migrations/20261217190000_storage_other_policies_hardening.sql` — **[EJECUTADO Y VALIDADO]** en Supabase (`qrusdsqgygfolxfrafyd`).
- `supabase/migrations/20261218141000_products_storage_rls_hardening.sql` — **[EJECUTADO Y VALIDADO]** en Supabase (`qrusdsqgygfolxfrafyd`). `ProductsPanel.jsx` y `NewProductPage.tsx` pasan `activeTenantId`, y `aiSuggestionService.ts` valida UUID, `rpcError` y extensión.

## Archivos modificados en esta sesión
- `src/pages/5-qaway-hub/8-inventario/src/components/header/Header.tsx`: eliminado fallback `|| document.documentElement`; solo muta `.qaway-inventario-root` si existe.
- `src/pages/5-qaway-hub/8-inventario/src/components/settings/BrandingSettings.tsx`: eliminadas las 8 ocurrencias de `font-mono`.
- `src/pages/5-qaway-hub/8-inventario/src/services/aiSuggestionService.ts`: `uploadImageToStorage` acepta `tenantId` opcional y, para `bucket === 'products'`, resuelve `get_auth_tenant_id()` para subir bajo `<tenant_id>/original/<archivo>`.
- `src/pages/5-qaway-hub/0-Estructuras SaaS/3- Tutorial/qaway-mascota-react/qaway-mascota-react/src/main.jsx` y `src/styles.css`: encapsulado bajo `.mascota-v1`.
- `src/pages/5-qaway-hub/7-creador de Contenido/qaway-creative-studio-react/qaway-creative-studio-react/src/App.tsx` y `src/styles.css`: encapsulado bajo `.creative-studio-v1`.
- `src/pages/5-qaway-hub/docs/.gitignore`: añadidos filtros obligatorios de secretos/credenciales.
- `src/pages/5-qaway-hub/docs/bitacora.md`: añadidas entradas `2026-12-17` y `2026-12-18`.

## Validación
- `qa-visual-check` detectó un corte en el `@import url(...)` y `#root` residual en `qaway-creative-studio-react/qaway-creative-studio-react/src/styles.css`; **corregido** (`@import` restaurado y `#root` reemplazado por `.creative-studio-v1`).
- `Header.tsx`: 0 ocurrencias de `document.documentElement`.
- `BrandingSettings.tsx`: 0 ocurrencias de `font-mono`.
- `qaway-mascota-react/src/styles.css`: 0 ocurrencias de `#root`/`:root`.
- `npm run typecheck`: exit 0 — 0 errores, 0 advertencias.
- `npm --prefix "src/pages/5-qaway-hub/3-academy" run typecheck`: exit 0 — 0 errores.
- `8-inventario/tsconfig.app.json`: 0 errores en `Header.tsx`, `BrandingSettings.tsx` y `aiSuggestionService.ts` (5 errores preexistentes fuera de alcance en `Sidebar.tsx`, `navigation.ts` y `routes.ts`).
