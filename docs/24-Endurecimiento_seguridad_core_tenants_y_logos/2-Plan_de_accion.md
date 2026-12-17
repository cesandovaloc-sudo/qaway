# 2. Plan de acción — Endurecimiento `core_tenants` + logos

**Fecha:** 2026-12-17

## Cambios

### A. Trigger `BEFORE UPDATE` en `core_tenants`

Función `public.fn_core_tenants_protect_sensitive_cols()` (SECURITY DEFINER, `search_path=public, pg_temp`):

- Bypass (RETURN NEW sin validar): `is_platform_admin()` true, `auth.role()='service_role'`, o `session_user IN ('postgres','supabase_admin')`.
- Para cualquier otro rol: bloquea con `RAISE EXCEPTION ... USING ERRCODE = '42501'` si cambia alguna columna sensible: `id, client_code, slug, subdomain, custom_domain, payment_settings, ai_settings, agent_config, deleted_at, created_at`.
- `status`: solo permite transición `draft -> active`; cualquier otra transición bloquea.

Trigger `trg_core_tenants_protect_sensitive_cols` (BEFORE UPDATE, FOR EACH ROW).

REVOKE a PUBLIC; GRANT EXECUTE a authenticated, service_role.

### B. Storage policies bucket `resources`, carpeta `logos/`

Recrear `resources_auth_insert_logos`, `resources_auth_update_logos`, `resources_auth_delete_logos` exigiendo:
- `bucket_id = 'resources'` y `foldername(name)[1] = 'logos'`.
- Y (`is_platform_admin()` OR (`is_tenant_admin()` AND (name = `logos/<tenant_id>.webp` OR name LIKE `logos/<tenant_id>/%`))).

Cubre ambos patrones reales (`logos/<id>.webp` y `logos/<id>/logo.webp`).

### C. Pendiente (siguiente migración)

- `acad_covers_auth_insert/update` (solo bucket_id).
- `acad_resources_auth_select` (solo bucket_id) + scoping por tenant en insert.
- `products_authenticated_insert` (sin filtro de tenant/rol).

## Migración

Archivo: `supabase/migrations/20261217180000_core_tenants_and_logos_rls_hardening.sql`.
