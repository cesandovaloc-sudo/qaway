# ADENDA OBLIGATORIA 2026-12-08 — Barrido de tablas aplicado a `customers`

> **Estado:** vigente desde el **2026-12-08**.
> **Base:** `docs/13-Estandar_creacion_apps_hub/4-Adenda-2026-12-08-seguridad-de-tablas.md`.
> **Revisión obligatoria:** todo agente que toque `public.customers` o las tablas operativas de Inventario debe aplicar este barrido antes de cerrar.

## Por qué esta adenda

`public.customers` ya cumple el mínimo (cero `anon`, RLS `TO authenticated`, `updated_at` con trigger, unicidad parcial por documento y por email). Pero el estándar anterior no exigía revisar **qué columnas puede escribir el cliente** ni **la idempotencia del upsert**. Se agregan esas verificaciones.

## Reglas específicas para `customers`

1. **`tenant_id` no lo elige el cliente.** El `WITH CHECK` debe forzar `tenant_id = get_auth_tenant_id()` (o platform admin). Un `UPDATE` no puede mover un cliente de tenant: si el `WITH CHECK` lo permite, se convierte en fuga entre empresas.
2. **`created_by` / `updated_by` los fija la BD o el servidor.** No se aceptan del payload del navegador como dato de autoría.
3. **Idempotencia del alta:** el upsert se hace por `(tenant_id, doc_type, doc_number)` o `(tenant_id, lower(email))`, con `ON CONFLICT` explícito. Un doble clic no puede crear dos clientes.
4. **`is_deleted` no se borra físicamente.** El borrado es lógico; los índices únicos ya excluyen `is_deleted = true`. Cualquier `DELETE` físico debe justificarse.
5. **CHECKs de contacto:** `email` vacío se normaliza a `NULL`; documento `''` se normaliza a `NULL`. Evita colisiones falsas en los índices parciales.
6. **Pruebas negativas:** intentar insertar con `tenant_id` ajeno, cambiar `tenant_id` en un `UPDATE` y duplicar documento/email. Las tres deben ser rechazadas o resueltas por `ON CONFLICT`.

## Estado del barrido

| Regla | Estado | Evidencia |
|---|---|---|
| Cero `anon` | ✅ | `3-Cambios_y_validacion.md` líneas 5–8 |
| RLS `TO authenticated` | ✅ | políticas `customers_hub_*` |
| `updated_at` + trigger | ✅ | `trg_customers_updated_at` |
| Unicidad parcial documento/email | ✅ | `customers_doc_unique`, `customers_tenant_email_idx` |
| `tenant_id` inmutable en UPDATE | ⚠️ **por verificar** | el `WITH CHECK` actual usa `tenant_id = get_auth_tenant_id()`; confirmar que un `UPDATE` no pueda mover el registro |
| Autoría fijada por servidor | ⚠️ **por verificar** | `created_by`/`updated_by` existen, pero no hay trigger que los sobrescriba |
| Pruebas negativas registradas | ❌ **pendiente** | no hay evidencia de intento de cruce de tenant |

Las dos verificaciones pendientes se ejecutan en el próximo barrido de Inventario; no bloquean Academy.
