# 3. Cambios y Validación — Hardening RLS (Tablas Globales)

**Estado:** **[EJECUTADO Y VALIDADO]** (2026-12-14)  
**Migraciones:**
- `supabase/migrations/20261214101200_global_tables_rls_hardening.sql` (Fase 1)
- `supabase/migrations/20261214113000_global_tables_rls_hardening_phase1b.sql` (Fase 1b, cierre de deuda)
- `supabase/migrations/20261214170000_global_tables_phase2_rename_core_hub.sql` (Fase 2, renombre controlado + views compatibilidad)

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

### Fase 2 (renombre controlado Opción A + compatibilidad)
11. Se renombraron 21 tablas globales BASE en `public` (el rename conserva RLS, policies, triggers, constraints y grants de la relación):
    - **`core_*` (identidad/empresas/seguridad):** `users -> core_users`, `tenants -> core_tenants`, `tenant_memberships -> core_tenant_memberships`, `user_active_context -> core_user_active_context`, `user_app_roles -> core_user_app_roles`, `user_invites -> core_user_invites`, `user_login_attempts -> core_user_login_attempts`, `user_password_events -> core_user_password_events`, `identity_tenant_creation_grants -> core_identity_tenant_creation_grants`, `shared_access_links -> core_shared_access_links`.
    - **`hub_*` (clientes/catálogo/suscripciones):** `customers -> hub_customers`, `app_catalog -> hub_app_catalog_c`, `app_plan_features -> hub_app_plan_features_c`, `app_plan_pricing -> hub_app_plan_pricing_c`, `saas_addon_pricing -> hub_saas_addon_pricing_c`, `saas_commercial_offers -> hub_saas_commercial_offers_c`, `subscription_plans -> hub_subscription_plans_c`, `subscription_plan_courses -> hub_subscription_plan_courses`, `subscriptions -> hub_subscriptions`, `tenant_app_subscriptions -> hub_tenant_app_subscriptions`, `tenant_app_subscription_addons -> hub_tenant_app_subscription_addons`.
12. Se crearon 21 VIEWs de compatibilidad con los nombres antiguos (`users`, `tenants`, `customers`, etc.) con `WITH (security_invoker = true)` apuntando a la tabla nueva. Se agregó comentario en cada vista indicando migración a nombre `core_`/`hub_`.
13. Grants en VIEWs de compatibilidad: privadas `SELECT,INSERT,UPDATE,DELETE` a `authenticated, service_role` + `REVOKE ALL FROM anon`; catálogos `SELECT,INSERT,UPDATE,DELETE` a `anon, authenticated, service_role` (alineado al estado previo).
14. No se renombraron `hub_notifications`, `hub_notification_preferences`, `hub_notification_recipients`, `hub_communication_events` porque ya cumplen prefijo `hub_`.

## 2. Validación en Supabase (evidencia)

### Fase 1/1b (evidencia previa)
- B1: RLS activo (`rowsecurity=true`) en tablas globales clave.
- B2: 0 filas de privilegios `anon` en tablas privadas globales.
- B3: policies normalizadas (privadas `{authenticated}` por operación; catálogos `{anon,authenticated}` solo SELECT).
- B4: 0 filas de policies privadas con rol `{public}`.
- D1: `set local role anon; select * from public.user_invites limit 1;` => `ERROR 42501 permission denied for table user_invites`.

### Fase 2 (evidencia real, 2026-12-14)
- **Tablas renombradas (21/21):** existen en `public` como BASE TABLE con `relrowsecurity=true` (todas `rls_enabled=true`, ninguna faltante).
- **Views compatibilidad (21/21):** existen con `reloptions = {security_invoker=true}` para todos los nombres antiguos (`users`, `tenants`, `tenant_memberships`, `user_active_context`, `user_app_roles`, `user_invites`, `user_login_attempts`, `user_password_events`, `identity_tenant_creation_grants`, `shared_access_links`, `customers`, `app_catalog`, `app_plan_features`, `app_plan_pricing`, `saas_addon_pricing`, `saas_commercial_offers`, `subscription_plans`, `subscription_plan_courses`, `subscriptions`, `tenant_app_subscriptions`, `tenant_app_subscription_addons`).
- **Anon revocado en privadas (views antiguas):** `information_schema.role_table_grants` para nombres privados antiguos => **0 filas**.
- **Anon en bases privadas renombradas (muestreo):** `core_users/core_tenants/core_user_invites/core_user_app_roles/hub_customers/hub_subscriptions` => **0 filas** para `anon`.
- **Triggers preservados (muestra real):** `core_users` (`set_users_updated_at`, `users_guard_permissions`, `users_prevent_role_escalation`), `core_tenants` (`on_tenant_before_insert_code`, `on_tenant_updated_at`), `core_user_app_roles` (`trg_uar_gp_permisos_minimos`), `hub_customers` (`trg_customers_updated_at`), `hub_tenant_app_subscriptions` (`protect_subscription_commercial_snapshot` x2).
- **Views responden (SELECT real):** `users` count=17, `tenants` count=13, `customers` count=5, `app_catalog` count=6, `subscriptions` count=0, `user_invites` count=21, `subscription_plans` count=2.

## 3. Notas de gate / pendientes
- No se ejecutó `EXPLAIN (ANALYZE, BUFFERS)` en esta sesión para medir costo por fila de helpers RLS (gate de rendimiento); recomendado medir con datos representativos.
- Las VIEWs de compatibilidad son temporales: migrar `.from('...')` en apps a `core_*`/`hub_*` y luego retirar views en fase controlada.
- La migración fase 1b se ajustó para usar `has_active_tenant_membership()` (función existente en BD) en lugar de `is_user_in_active_tenant()` (no presente en la BD al momento de ejecución).
