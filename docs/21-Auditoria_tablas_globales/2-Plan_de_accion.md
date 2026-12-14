# 2. Plan de Acción y Propuesta Controlada de Nombres — Tablas Globales

## Fase 1: Hardening RLS sin renombrar (cero riesgo de ruptura)

1. **`tenants`**:
   - Evaluar si `tenants_public_read_active` se requiere para algún flujo público (si no, restringir a `TO authenticated` o exponer solo vía RPC `SECURITY DEFINER` por `slug`).
   - Corregir tautología en `tenants_self_update` y mover políticas administrativas a `TO authenticated`.
2. **Identidad y acceso (`users`, `user_invites`, `user_app_roles`, `user_active_context`, `shared_access_links`, `identity_tenant_creation_grants`)**:
   - `REVOKE ALL ON TABLE ... FROM anon`.
   - Separar políticas `ALL` en políticas por operación (`SELECT`, `INSERT`, `UPDATE`, `DELETE`) `TO authenticated`.
   - Usar `(select auth.uid())` para evitar evaluación por fila.
3. **Triggers de inmutabilidad**:
   - Asegurar `BEFORE UPDATE` en `users` (`role`, `tenant_id` inmutables para no-admins) y `tenants` (`slug`, `status`, `client_code` inmutables para `tenant_admin`).

## Fase 2: Propuesta controlada de nomenclatura (solo con plan de migración)

Dado que `users`, `tenants` y `customers` tienen múltiples conexiones activas en el Hub y apps:
- **Se mantienen sin renombrar** (estándar `qaway-app-bootstrap` §1): `public.users`, `public.tenants`, `public.customers`.
- **Propuesta futura con vistas de compatibilidad** (si se decide unificar prefijo `core_` o `hub_` en tablas sin prefijo):
  - `app_catalog` / `app_plan_*` / `saas_*` → `hub_catalogo_apps`, `hub_planes_precios`, etc.
  - Estrategia segura: crear tabla nueva o renombrar + mantener `VIEW` temporal con el nombre anterior mientras cada app migra su `.from(...)`.
