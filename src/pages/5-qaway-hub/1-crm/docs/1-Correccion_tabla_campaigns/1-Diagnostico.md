# 1. Diagnóstico — Tabla `campaigns` → `crm_campaigns`

**Fecha:** 2026-12-02  
**Alcance:** Web / BD compartida (Supabase) + App CRM (`src/pages/5-qaway-hub/1-qawayLab-CRM/`)  
**Estado:** Diagnóstico completo, sin ejecutar cambios.

## Problema

La tabla `public.campaigns` fue creada con un nombre genérico en la migración
`supabase/migrations/20260917140000_crm_waba_omnichannel.sql` (sección 2).
Ese nombre no está namespacado por módulo, lo que genera dos riesgos:

1. **Colisión de nombres** con otras apps del hub que también manejan "campañas"
   (marketing, inventario, agenda, tienda, clínica, etc.), que podrían crear o
   necesitar una tabla homónima en el mismo schema `public`.
2. **Ambigüedad de ownership**: no queda claro que la tabla pertenece al CRM;
   un agente o desarrollador puede asumir que es compartida y modificarla
   rompiendo el CRM.

## Consumidores actuales (frontend)

Solo el CRM consume la tabla:

- `src/pages/5-qaway-hub/1-qawayLab-CRM/adapters/crmAdapter.js` L184
  - `supabase.from('campaigns').select('*')` (filtrado opcional por `tenant_id`)
  - Función: `getCampaigns(tenantId = null)`

No se encontraron otras referencias a `'campaigns'` en el CRM ni en `waba-crm`.

## Definición actual de la tabla (`public.campaigns`)

Columnas (migración `20260917140000_crm_waba_omnichannel.sql`):

| Columna       | Tipo        | Default           |
|---------------|-------------|-------------------|
| id            | text (PK)   | —                 |
| tenant_id     | uuid (FK)   | —                 |
| name          | text        | —                 |
| platform      | text        | 'meta_ads'        |
| spend         | numeric     | 0                 |
| revenue       | numeric     | 0                 |
| roas          | numeric     | 0                 |
| leads_count   | int         | 0                 |
| sales_count   | int         | 0                 |
| status        | text        | 'active'          |
| metadata      | jsonb       | '{}'              |
| created_at    | timestamptz | now()             |
| updated_at    | timestamptz | now()             |

Índice: `idx_campaigns_tenant on (tenant_id, platform)`  
RLS: habilitado, política `campaigns_all_policy` (for all using true).

## Propuesta

Renombrar `public.campaigns` → `public.crm_campaigns` y actualizar el único
consumidor (CRM adapter). No se cambia estructura ni datos, solo el nombre
(namespacing por módulo, consistente con el prefijo `crm_` del resto del CRM).

## Alcance de impacto

- BD: 1 tabla + 1 índice + 1 política RLS + 1 migración nueva.
- Código: 1 línea en `crmAdapter.js` (`from('campaigns')` → `from('crm_campaigns')`).
- Sin impacto en otros módulos (ninguno consume `campaigns`).

## No ejecutado aún

Este documento es solo diagnóstico. No se ha tocado BD ni código. Ver
`3-Cambios_y_validacion.md` para el estado de ejecución.