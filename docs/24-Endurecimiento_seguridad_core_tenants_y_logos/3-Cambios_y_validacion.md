# 3. Cambios y validación — Endurecimiento `core_tenants` + logos

**Fecha:** 2026-12-17
**Estado:** [EJECUTADO Y VALIDADO — 2026-12-17]

## Cambios aplicados

- Migración `supabase/migrations/20261217180000_core_tenants_and_logos_rls_hardening.sql` ejecutada en BD (`qrusdsqgygfolxfrafyd`).
- Trigger `trg_core_tenants_protect_sensitive_cols` creado en `public.core_tenants`.
- Función `public.fn_core_tenants_protect_sensitive_cols()` creada (SECURITY DEFINER).
- Políticas `resources_auth_insert_logos`, `resources_auth_update_logos`, `resources_auth_delete_logos` recreadas con filtro de tenant/rol.

## Validación

- `SELECT tgname FROM pg_trigger WHERE tgrelid='public.core_tenants'` → incluye `trg_core_tenants_protect_sensitive_cols`. OK.
- `SELECT policyname, with_check FROM pg_policies WHERE ... policyname='resources_auth_insert_logos'` → incluye `is_platform_admin() OR (is_tenant_admin() AND (name = 'logos/<tenant_id>.webp' OR name LIKE 'logos/<tenant_id>/%'))`. OK.
- Migración ejecutada sin error (salida vacía = éxito).

## Pruebas pendientes (requieren usuario autenticado real)

- Como `tenant_admin` real: intentar `UPDATE core_tenants SET slug='x'` → esperado `42501`.
- Como `tenant_admin` real: `UPDATE core_tenants SET name='nuevo'` → esperado éxito.
- Como `tenant_admin` real: subir logo en `logos/<otro_tenant>.webp` → esperado fallo de RLS.
- Como platform admin: operaciones anteriores → éxito.

## Referencias

- Frontend que usa columnas seguras: `src/pages/5-qaway-hub/4-gestor_proyectos/src/modules/configuracion/EmpresaTab.tsx`, `src/pages/5-qaway-hub/y-Alta_y_acceso/onboarding/HubOnboardingPage.jsx`, `src/pages/auth/CompletarPerfilPage.jsx`.
- Edge function que crea tenant en `draft`: `supabase/functions/register-brand/index.ts`.
