# 1. Diagnóstico — Tabla común de Clientes (`public.customers`) y endurecimiento de Inventario

**Fecha:** 2026-12-04  
**Alcance:** Nivel Web / BD compartida (`public.customers`) + Nivel App Inventario (`inventory_locations`, `inventory_movements`, `invoices`, `invoice_lines`).  
**Fuera de alcance (otro agente):** Tablas de Agenda (`businesses`, `event_types`, `schedules`, `availability_exceptions`, `bookings`, `reminders`).

---

## Hallazgos verificados en BD en vivo y código

1. **`public.customers` (propuesta como tabla maestra de Clientes del Hub):**
   * **Uso actual en código:** consumida únicamente por `10-qawaylab-inventario` (`customerService.ts`, `dashboardService.ts`, `SuppliersPage.tsx`, `NewPurchaseOrderPage.tsx`).
   * **Bloqueo transversal:** la política RLS vigente (`customers_tenant_plan_all`) exige `user_can_use_feature('inventario', 'inventory')`, impidiendo que otras apps del Hub (Agenda, CRM, Clínica, Pagos, Suscripciones, Hotel) lean o registren clientes si el tenant no tiene Inventario contratado.
   * **Seguridad `anon`:** `anon` conserva privilegios de tabla completos (`SELECT, INSERT, UPDATE, DELETE, TRUNCATE...`) y la política está en `roles: ["public"]` en lugar de `TO authenticated`.
   * **Índice único global:** `customers_doc_unique` está sobre `(doc_type, doc_number)` sin `tenant_id`, generando colisión entre empresas distintas.
   * **Índice y columnas faltantes según `docs/13-Estandar_creacion_apps_hub`:** falta índice sobre `tenant_id`, índice por `(tenant_id, lower(email))` para flujos sin documento, `updated_at` (+ trigger), `created_by`, `updated_by` e `is_deleted`.

2. **Tablas propias de Inventario (`inventory_locations`, `inventory_movements`, `invoices`, `invoice_lines`):**
   * Todas tienen `rls: true`, pero `anon` conserva privilegios completos a nivel de tabla y sus políticas están en `roles: ["public"]` en vez de `TO authenticated`.
   * `invoices_numero_unique` es global `(numero)` sin `tenant_id`.

3. **Nota para el agente de Agenda (`8-qawaylab-agenda`):**
   * `businesses` conserva privilegios de escritura para `anon` y las políticas `businesses_tenant_owner`, `agenda_bookings_owner` y `agenda_child_owner` están en `roles: ["public"]`.
   * `bookings` guarda `customer_name`, `customer_email`, `customer_phone` sin `customer_id`.
