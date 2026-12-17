# 1. Diagnóstico — Endurecimiento de `core_tenants` y `storage.objects` (logos)

**Fecha:** 2026-12-17
**Alcance:** Seguridad BD (transversal). Afecta a todas las apps del Hub que leen/escriben `core_tenants` y el bucket `resources/logos/`.

## Hallazgo 1 — `public.core_tenants` (`tenants_self_update`)

- Política RLS PERMISSIVE para `authenticated` con `cmd=UPDATE`:
  - `qual` / `with_check`: `is_tenant_admin() AND id = get_auth_tenant_id()`.
- No existe trigger de protección de columnas (solo `handle_updated_at` y `trg_set_tenant_client_code`).
- Consecuencia: un `tenant_admin` puede ejecutar `UPDATE core_tenants SET slug=..., status='suspended', payment_settings=..., ai_settings=..., agent_config=..., deleted_at=...` directamente con el cliente Supabase; RLS lo permite.
- Uso legítimo en frontend (solo columnas seguras):
  - `EmpresaTab.tsx`: `name, legal_name, branding, content, features`.
  - `HubOnboardingPage.jsx`: `name, legal_name, branding, content, features, status (draft -> active)`.
  - `CompletarPerfilPage.jsx`: `name, legal_name, content, features, status (-> active)`.
- Columnas sensibles: `slug, subdomain, custom_domain, client_code, status (transiciones arbitrarias), payment_settings, ai_settings, agent_config, deleted_at, created_at, id`.

## Hallazgo 2 — `storage.objects` bucket `resources`, carpeta `logos/`

- `resources_auth_insert_logos`, `resources_auth_update_logos`, `resources_auth_delete_logos` solo validan `(storage.foldername(name))[1] = 'logos'`, sin validar `tenant_id` ni rol.
- Consecuencia: cualquier autenticado puede subir/borrar en `logos/<cualquier ruta>`.
- Patrones reales en uso:
  - `EmpresaTab.tsx`: `logos/<tenant_id>.webp`.
  - `HubOnboardingPage.jsx`: `logos/<tenant_id>/logo.webp`.

## Hallazgo 3 — Otras políticas de Storage (registradas, NO corregidas en esta migración)

- `acad_covers_auth_insert` / `acad_covers_auth_update`: solo `bucket_id = 'acad_covers'`.
- `acad_resources_auth_select`: solo `bucket_id` (insert valida membership pero sin scoping por tenant en el path).
- `products_authenticated_insert`: solo `bucket_id` + `auth.role()='authenticated'`.

## Por qué no se detectó antes

- Las pruebas funcionales solo envían columnas legítimas; el hueco solo se activa con un cliente malicioso.
- Las políticas son PERMISSIVE (semántica OR); basta una que permita.
- No hay tests de RLS con roles reales de usuario (solo `service_role`/platform admin, que bypasean RLS).
