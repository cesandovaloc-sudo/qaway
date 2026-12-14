# 3. Cambios y Validación — Hardening RLS (Tablas Globales)

**Estado:** **[EJECUTADO Y VALIDADO]** (2026-12-14)  
**Migraciones:**
- `supabase/migrations/20261214101200_global_tables_rls_hardening.sql` (Fase 1)
- `supabase/migrations/20261214113000_global_tables_rls_hardening_phase1b.sql` (Fase 1b, cierre de deuda)

**Proyecto Supabase:** `qrusdsqgygfolxfrafyd`

## 1. Cambios aplicados

### Fase 1
1. `REVOKE ALL ON TABLE ... FROM anon` en 13 tablas globales privadas (`users`, `tenants`, `tenant_memberships`, `user_active_context`, `user_app_roles`, `user_invites`, `user_login_attempts`, `user_password_events`, `identity_tenant_creation_grants`, `shared_access_links`, `subscriptions`, `tenant_app_subscriptions`, `tenant_app_subscription_addons`).
2. `tenants`: eliminada `tenants_public_read_active` (exposición anon), corregida tautología en `tenants_self_update`, políticas movidas a `TO authenticated`.
3. `users`: políticas movidas a `TO authenticated` con `(select auth.uid())`.
4. `shared_access_links` y `user_active_context`: políticas `ALL` separadas por operación (`SELECT`, `INSERT`, `UPDATE`, `DELETE`) `TO authenticated`.

### Fase 1b (cierre)
5. `user_app_roles`: políticas normalizadas a `TO authenticated`, separadas por operación (admin + tenant_admin + own_read). Se usa `has_active_tenant_membership()` en checks tenant_admin (función existente en BD).
6. `user_invites`: políticas normalizadas a `TO authenticated`, separadas por operación (admin + tenant_read + tenant_admin).
7. `identity_tenant_creation_grants`: normalizada a `TO authenticated`, separada por operación; `auth.uid()` envuelto en `(select auth.uid())`.
8. `tenant_app_subscription_addons`: normalizada a `TO authenticated`, separada por operación.
9. `subscriptions`: policy de lectura propia normalizada a `TO authenticated` con `(select auth.uid())`.
10. Catálogos públicos (`app_catalog`, `app_plan_features`, `subscription_plan_courses`, `subscription_plans`): políticas explícitas `TO anon, authenticated` (lectura pública intencional/documentada).

## 2. Validación en Supabase (evidencia)

### B1 — RLS activo (todas `rowsecurity=true`)
Tablas verificadas: `app_catalog`, `app_plan_features`, `identity_tenant_creation_grants`, `shared_access_links`, `subscription_plan_courses`, `subscription_plans`, `subscriptions`, `tenant_app_subscription_addons`, `tenant_app_subscriptions`, `tenant_memberships`, `tenants`, `user_active_context`, `user_app_roles`, `user_invites`, `user_login_attempts`, `user_password_events`, `users`.

### B2 — anon sin privilegios en tablas privadas globales
Resultado: **0 filas**.

### B3 — Policies normalizadas
- Privadas globales corregidas: roles `{authenticated}`, comandos separados (SELECT/INSERT/UPDATE/DELETE) según tabla.
- Catálogos: `{anon,authenticated}` solo SELECT (intencional).

### B4 — Sin policies privadas con rol `{public}`
Resultado: **0 filas**.

### D1 — Prueba negativa (anon)
`set local role anon; select * from public.user_invites limit 1;`  
Resultado: **ERROR 42501 permission denied for table user_invites** (esperado).

## 3. Notas de gate / pendientes no bloqueantes
- No se ejecutó `EXPLAIN (ANALYZE, BUFFERS)` en esta sesión para medir costo por fila de helpers RLS (`is_admin/get_auth_tenant_id/has_active_tenant_membership/is_tenant_admin`). Recomendado medir con patrón del gate cuando haya carga/datos representativos.
- Renombre a `core_`/`hub_` queda para Fase 2 (con VIEW de compatibilidad previa), según plan.
- La migración fase 1b se ajustó para usar `has_active_tenant_membership()` (función existente en BD) en lugar de `is_user_in_active_tenant()` (no presente en la BD al momento de ejecución).

## 3. Evidencia `EXPLAIN (ANALYZE, BUFFERS)` en tablas globales (`authenticated`)

- `SELECT id, name, status FROM public.tenants LIMIT 10` bajo `SET LOCAL ROLE authenticated`:
  - `Execution Time: 2.655 ms` (`Buffers: shared hit=30`, `Rows Removed by Filter: 13`).
