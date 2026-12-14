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

## Fase 2: Decisión oficial — Opción A (`core_` + `hub_`)

**Aprobado por el dueño (2026-12-14):** toda tabla transversal nueva o migrada debe seguir la **Opción A**:
- **`core_*`**: identidad, usuarios, empresas (`tenants`), membresías, contexto, invitaciones, seguridad y enlaces compartidos.
- **`hub_*`**: clientes (`customers`), catálogo comercial, planes, suscripciones y notificaciones del Hub.
- Catálogos terminan en `_c`; tablas puente usan `<prefijo>_<entidad>_<relacion>`.

### Regla obligatoria para otros agentes
1. **No crear tablas transversales sin prefijo `core_` o `hub_`**.
2. **No renombrar `users`, `tenants` ni `customers` directamente** sin crear primero una `VIEW` de compatibilidad temporal con el nombre anterior, para no romper apps activas.
3. Todo cambio en tablas globales debe pasar primero por **Fase 1 (Hardening RLS)** antes de cualquier renombrado.
