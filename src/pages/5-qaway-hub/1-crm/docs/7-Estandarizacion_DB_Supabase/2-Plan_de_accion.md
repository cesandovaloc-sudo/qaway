# 2. Plan de Acción — Estandarización DB / Supabase (CRM)

**Fecha:** 2026-12-03  
**Estado:** Borrador para revisión. **No ejecutado.**

## 2.1 Objetivo

Alinear `public.leads` y `public.crm_campaigns` al estándar Hub §5.3 sin romper datos reales, dejando el borrador SQL listo para aplicar tras aprobación.

## 2.2 Alcance

- Tablas: `public.leads` (→ `public.crm_leads`), `public.crm_campaigns`.
- No se crean nuevas apps ni se toca GP ni la web principal.
- El frontend (`crmAdapter.js`, `CRMContext.jsx`) se actualiza **en el mismo despliegue** que la migración, no antes.

## 2.3 Pasos propuestos (orden de ejecución)

1. **Respaldo / verificación de duplicados**  
   Consultar conteos y duplicados (`whatsapp`, `id`) antes de crear índices `UNIQUE`.

2. **Renombrar tabla** `public.leads → public.crm_leads` (idempotente).

3. **Renombrar columna** `tenant_id → empresa_id` en ambas tablas.

4. **Backfill** de `empresa_id` nulo al Master Tenant `00000000-0000-0000-0000-000000000001`.

5. **NOT NULL + FK** sobre `empresa_id`.

6. **Columnas estándar** (`created_by`, `updated_by`, `is_deleted`) + `metadata` garantizada.

7. **Trigger** `updated_at` con `public.hub_set_updated_at()`.

8. **Índices** sobre `empresa_id` y llaves frecuentes + `UNIQUE` parciales.

9. **RLS estricto** `TO authenticated`, eliminando políticas `USING (true)` / ramas `anon`, y `REVOKE` a `anon`.

10. **Catálogos `_c` (opcional, sección 2.5)** — requiere decisión.

11. **Actualización de frontend** (`crmAdapter.js`: tabla `crm_leads`, columna `empresa_id`) y validación typecheck + tests.

12. **Registro final** en `supabase/migrations/` con nombre `YYYYMMDDHHMMSS_crm_estandarizacion_db.sql` y marcado `[EJECUTADO Y VALIDADO]`.

## 2.4 Riesgos y mitigaciones

| Riesgo | Mitigación |
|---|---|
| Duplicados en `whatsapp` bloquean índice `UNIQUE` | Verificar antes; si hay duplicados, limpiar o omitir ese índice |
| Frontend desincronizado tras renombrar | Aplicar migración y cambio de adapter en el mismo deploy |
| RLS estricto corta captura anónima de leads | Mover captura pública a Edge Function con `service_role` |
| `empresa_id NOT NULL` falla si hay filas huérfanas | Backfill previo al `SET NOT NULL` |

## 2.5 Catálogos `_c` (propuesta opcional)

El estándar exige catálogos `_c` para listas cerradas. El CRM actual usa `CHECK` constraints para `status` y `channel`. Se propone (opcional, requiere decisión):

- `public.crm_lead_estados_c` (codigo, nombre, activo, orden)
- `public.crm_lead_canales_c` (codigo, nombre, activo, orden)

No se incluyen como obligatorias en el borrador SQL principal; están en sección comentada del archivo `.sql` para activarlas solo si se decide.

## 2.6 Archivos generados

- `1-Diagnostico.md`
- `2-Plan_de_accion.md`
- `3-Cambios_y_validacion.md`
- `4-Borrador_estandarizacion_DB.sql` (borrador, **no ejecutado**)

## 2.7 Aprobación requerida

Para ejecutar, responder **"aplica"** (o ajustar el borrador). Sin esa confirmación no se toca Supabase ni se mueve el SQL a `supabase/migrations/`.