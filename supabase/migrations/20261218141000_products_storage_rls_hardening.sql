-- Endurecimiento de INSERT en storage.objects para bucket 'products' por tenant_id
-- Aplicada y validada en Supabase (qrusdsqgygfolxfrafyd) el 2026-12-18.
-- Precondicion cumplida: uploadImageToStorage (aiSuggestionService.ts) sube bajo <tenant_id>/original/<archivo>,
-- y ProductsPanel.jsx / NewProductPage.tsx pasan activeTenantId.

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
