# 2. Plan de acción — Endurecimiento de seguridad, CSS Scoped y normativa documental

## A. Ya ejecutado por sesiones previas (`ad8bf3ea`, `72e7eb4d`, `c40d859a`)
1. `supabase/migrations/20261217180000_core_tenants_and_logos_rls_hardening.sql`:
   - Trigger `trg_core_tenants_protect_sensitive_cols` en `public.core_tenants`.
   - Políticas `resources_auth_insert_logos`, `resources_auth_update_logos`, `resources_auth_delete_logos` con filtro por `tenant_id` y rol.
2. `supabase/migrations/20261217190000_storage_other_policies_hardening.sql`:
   - Endurecimiento de `acad_covers_*` y `acad_resources_*`.
3. `8-inventario`:
   - `BrandingContext.tsx` migrado a `scopeRef`.
   - `LiquidationsPanel.css` encapsulado bajo `.liq-app`.

## B. Cierre aplicado en esta iniciativa (`2026-12-18`)
1. **CSS Scoped estricto:**
   - `8-inventario/src/components/header/Header.tsx`: eliminar fallback `|| document.documentElement`.
   - `8-inventario/src/components/settings/BrandingSettings.tsx`: eliminar todas las ocurrencias de `font-mono`.
   - `qaway-mascota-react`: añadir clase raíz `.mascota-v1` en `main.jsx` y encapsular `src/styles.css` bajo `.mascota-v1`.
   - `qaway-creative-studio-react`: añadir clase raíz `.creative-studio-v1` en `App.tsx` y encapsular `src/styles.css` bajo `.creative-studio-v1`.
2. **Preparación para endurecer bucket `products`:**
   - Actualizar `8-inventario/src/services/aiSuggestionService.ts` (`uploadImageToStorage`) para anteponer `<tenant_id>/` en `products` (resolviendo `tenantId` o vía `supabase.rpc('get_auth_tenant_id')`).
3. **Documentación normativa:**
   - Completar `src/pages/5-qaway-hub/docs/.gitignore` con los 7 filtros de credenciales.
   - Actualizar `src/pages/5-qaway-hub/docs/bitacora.md`.

## C. Migración de `products` — **[EJECUTADO Y VALIDADO]** (`2026-12-18`)

Registrada en `supabase/migrations/20261218141000_products_storage_rls_hardening.sql`.
`ProductsPanel.jsx` y `NewProductPage.tsx` ahora pasan `activeTenantId`, y `aiSuggestionService.ts` valida `rpcError`, formato UUID y extensión antes de subir a `<tenant_id>/original/<archivo>`.

```sql
DROP POLICY IF EXISTS products_authenticated_insert ON storage.objects;

CREATE POLICY products_authenticated_insert
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'products'::text
  AND (
    (SELECT public.is_platform_admin())
    OR (
      (SELECT public.is_tenant_admin())
      AND (storage.foldername(name))[1] = ((SELECT public.get_auth_tenant_id()))::text
    )
  )
);
```
