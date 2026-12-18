# 3. Cambios y validación

**Fecha:** 2026-12-18  
**Estado de migraciones previas:**
- `supabase/migrations/20261217180000_core_tenants_and_logos_rls_hardening.sql` — **[EJECUTADO Y VALIDADO]** en Supabase (`qrusdsqgygfolxfrafyd`).
- `supabase/migrations/20261217190000_storage_other_policies_hardening.sql` — **[EJECUTADO Y VALIDADO]** en Supabase (`qrusdsqgygfolxfrafyd`).
- Borrador SQL `products_authenticated_insert` (ver `2-Plan_de_accion.md`) — **[PENDIENTE DE DESPLIEGUE DE FRONTEND]** antes de ejecutar en BD.

## Archivos modificados en esta sesión
- `src/pages/5-qaway-hub/8-inventario/src/components/header/Header.tsx`: eliminado fallback `|| document.documentElement`; solo muta `.qaway-inventario-root` si existe.
- `src/pages/5-qaway-hub/8-inventario/src/components/settings/BrandingSettings.tsx`: eliminadas las 8 ocurrencias de `font-mono`.
- `src/pages/5-qaway-hub/8-inventario/src/services/aiSuggestionService.ts`: `uploadImageToStorage` acepta `tenantId` opcional y, para `bucket === 'products'`, resuelve `get_auth_tenant_id()` para subir bajo `<tenant_id>/original/<archivo>`.
- `src/pages/5-qaway-hub/0-Estructuras SaaS/3- Tutorial/qaway-mascota-react/qaway-mascota-react/src/main.jsx` y `src/styles.css`: encapsulado bajo `.mascota-v1`.
- `src/pages/5-qaway-hub/7-creador de Contenido/qaway-creative-studio-react/qaway-creative-studio-react/src/App.tsx` y `src/styles.css`: encapsulado bajo `.creative-studio-v1`.
- `src/pages/5-qaway-hub/docs/.gitignore`: añadidos filtros obligatorios de secretos/credenciales.
- `src/pages/5-qaway-hub/docs/bitacora.md`: añadidas entradas `2026-12-17` y `2026-12-18`.

## Validación
- Pendiente de ejecución por `qa-visual-check` (`typecheck` + verificación de source sin `:root`/`#root`/`document.documentElement` en los archivos modificados).
