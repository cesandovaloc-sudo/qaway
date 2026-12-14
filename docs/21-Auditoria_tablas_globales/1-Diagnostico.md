# 1. Diagnóstico — Auditoría de Tablas Globales de Plataforma

**Fecha:** 2026-12-14  
**Proyecto Supabase:** `qrusdsqgygfolxfrafyd` (Qaway Lab Project)  
**Rama:** `main-web`

## 1. Alcance: Tablas Globales vs. Apps

Las **tablas globales** son consumidas por toda la plataforma (Web pública + Qaway Hub + todas las apps):

- **Identidad y acceso**: `users`, `tenants`, `tenant_memberships`, `user_active_context`, `user_app_roles`, `user_invites`, `user_login_attempts`, `user_password_events`, `identity_tenant_creation_grants`, `shared_access_links`.
- **Catálogo, planes y suscripciones**: `app_catalog`, `app_plan_features`, `app_plan_pricing`, `saas_addon_pricing`, `saas_commercial_offers`, `subscription_plans`, `subscription_plan_courses`, `subscriptions`, `tenant_app_subscriptions`, `tenant_app_subscription_addons`.
- **Maestra transversal y mensajería**: `customers`, `hub_notifications`, `hub_notification_preferences`, `hub_notification_recipients`, `hub_communication_events`.

## 2. Hallazgos reales de la auditoría en Supabase

1. **Exposición `anon` en `tenants`**:
   - Política `tenants_public_read_active` (`SELECT`, `roles: {anon,authenticated}`, `qual: status = 'active'`). Permite a usuarios anónimos listar todos los tenants activos.
2. **Bug en `WITH CHECK` de `tenants_self_update`**:
   - La subconsulta tiene `WHERE (tenants_1.id = tenants_1.id)` (tautología) en lugar de comparar contra la fila actualizada.
3. **Políticas con `roles: {public}` en lugar de `TO authenticated`**:
   - `users`, `tenants`, `user_invites`, `user_app_roles`, `user_active_context`, `shared_access_links`, `subscriptions`, `tenant_app_subscription_addons`, `identity_tenant_creation_grants` usan `{public}` en políticas administrativas/operativas.
4. **Políticas `ALL` sin separar por operación**:
   - `shared_access_links_tenant_all`, `user_active_context_manage_own`, `uar_admin_all`, `uar_tenant_admin_manage`, `invites_admin_all`, `invites_tenant_admin_manage`, `tas_addons_admin_all`.
5. **Catálogos públicos con `USING (true)`**:
   - `app_catalog_read`, `app_plan_features_read`, `Plan Courses Public Read`.
