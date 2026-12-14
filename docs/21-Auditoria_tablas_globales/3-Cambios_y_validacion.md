# 3. Cambios y Validación — Fase 1 Hardening RLS (Tablas Globales)

**Estado:** **[EJECUTADO Y VALIDADO]** (2026-12-14)  
**Migración:** `supabase/migrations/20261214101200_global_tables_rls_hardening.sql`  
**Proyecto Supabase:** `qrusdsqgygfolxfrafyd`

## 1. Cambios aplicados

1. `REVOKE ALL ON TABLE ... FROM anon` en 13 tablas globales privadas (`users`, `tenants`, `tenant_memberships`, `user_active_context`, `user_app_roles`, `user_invites`, `user_login_attempts`, `user_password_events`, `identity_tenant_creation_grants`, `shared_access_links`, `subscriptions`, `tenant_app_subscriptions`, `tenant_app_subscription_addons`).
2. `tenants`: eliminada `tenants_public_read_active` (exposición `anon`), corregida tautología en `tenants_self_update`, políticas movidas a `TO authenticated`.
3. `users`: políticas movidas a `TO authenticated` con `(select auth.uid())`.
4. `shared_access_links` y `user_active_context`: políticas `ALL` separadas por operación (`SELECT`, `INSERT`, `UPDATE`, `DELETE`) `TO authenticated`.

## 2. Validación en Supabase

- `information_schema.role_table_grants` para `grantee = 'anon'` en `users`, `tenants`, `shared_access_links`, `user_active_context`, `subscriptions`: **0 filas** (`anon` sin privilegios).
