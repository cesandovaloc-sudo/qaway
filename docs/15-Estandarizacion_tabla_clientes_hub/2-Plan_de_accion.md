# 2. Plan de Acción — Clientes del Hub y Endurecimiento de Inventario

**Fecha:** 2026-12-04  
**Referencia:** `docs/13-Estandar_creacion_apps_hub/2-Plan_de_accion.md` (sección 5.3).

---

## Alcance por niveles

### A. Nivel Web / BD compartida (`public.customers`)
1. **Mantener el nombre común `public.customers` y columna `tenant_id`** para no romper `10-qawaylab-inventario` mientras el resto de apps del Hub se conectan.
2. **Desacoplar de Inventario:** reemplazar `customers_tenant_plan_all` (que exigía `user_can_use_feature('inventario', 'inventory')`) por políticas separadas `TO authenticated` (`SELECT`, `INSERT`, `UPDATE`, `DELETE`) basadas en `is_platform_admin() OR tenant_id = get_auth_tenant_id()`.
3. **Cerrar acceso `anon` directo:** `REVOKE ALL ON TABLE public.customers FROM anon`. Los flujos públicos sin sesión (citas, hotel, suscripciones por correo, checkout) deberán pasar por RPC `SECURITY DEFINER` o Edge Function controlada.
4. **Columnas e índices estándar:**
   * Agregar `updated_at timestamptz NOT NULL DEFAULT now()` + trigger `trg_customers_updated_at` usando `public.hub_set_updated_at()`.
   * Agregar `created_by uuid`, `updated_by uuid`, `is_deleted boolean NOT NULL DEFAULT false`.
   * Crear índice `customers_tenant_idx (tenant_id)`.
   * Reemplazar `customers_doc_unique` por índice único parcial por empresa: `(tenant_id, doc_type, doc_number) WHERE doc_type IS NOT NULL AND doc_type <> 'SIN_DOC' AND doc_number IS NOT NULL AND doc_number <> '' AND is_deleted = false`.
   * Crear índice `customers_tenant_email_idx` sobre `(tenant_id, lower(email)) WHERE email IS NOT NULL AND email <> '' AND is_deleted = false`.

### B. Nivel App Inventario (`inventory_locations`, `inventory_movements`, `invoices`, `invoice_lines`)
1. `REVOKE ALL ... FROM anon` y reafirmar `GRANT SELECT, INSERT, UPDATE, DELETE ... TO authenticated` y `ALL TO service_role`.
2. Reemplazar políticas `FOR ALL TO public` por políticas `TO authenticated` separadas (`SELECT`, `INSERT`, `UPDATE`, `DELETE`) conservando `user_can_use_feature('inventario', 'inventory')` donde ya aplicaba.
3. Reemplazar `invoices_numero_unique` global `(numero)` por `(tenant_id, numero)` para evitar colisión entre empresas.
