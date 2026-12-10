# 1. Diagnóstico — Estandarización DB / Supabase (CRM)

**Fecha:** 2026-12-03  
**Alcance:** Solo CRM (`src/pages/5-qaway-hub/1-qawayLab-CRM/`) y las tablas que consume (`public.leads`, `public.crm_campaigns`).  
**Referencia estándar:** `docs/13-Estandar_creacion_apps_hub/2-Plan_de_accion.md` §5.3 y checklist §3 (`3-Cambios_y_validacion.md`).

## 1.1 Tablas consumidas por el CRM

| Tabla actual | Origen | Consumida por |
|---|---|---|
| `public.leads` | `supabase/migrations/20260917140000_crm_waba_omnichannel.sql` | `src/.../src/services/crmAdapter.js` (`getLeads`, `insertLead`, `updateLeadStatus`, `updateLeadChat`, `subscribeToLeads`) |
| `public.crm_campaigns` | renombrada desde `public.campaigns` (migración `20261202120000_...sql`) | `crmAdapter.js` (`getCampaigns`) |

## 1.2 Hallazgos de incumplimiento vs. estándar

1. **Prefijo de tabla faltante en `leads`**  
   `public.leads` no tiene prefijo `crm_`; solo `campaigns` se renombró a `crm_campaigns`. Inconsistencia con el estándar `<app>_<entidad>`.

2. **Clave multi-tenant nullable y nombre no estándar**  
   Ambas tablas usan `tenant_id uuid` (nullable, `REFERENCES public.tenants(id) ON DELETE CASCADE`). El estándar exige `empresa_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE`.

3. **Columnas estándar faltantes**  
   - Operativas: `created_by`, `updated_by`, `is_deleted`.  
   - (Solo catálogos `_c`) `activo`, `codigo`, `orden`.  
   No existen en ninguna de las dos tablas.

4. **Trigger `updated_at` ausente**  
   `updated_at` existe pero no hay trigger `BEFORE UPDATE` (`trg_<tabla>_updated_at`). La actualización manual desde el cliente es la única que la mantiene.

5. **RLS abierto**  
   Existen políticas con `USING (true)` / `WITH CHECK (true)` (migración base) y, tras saneamientos posteriores, ramas `anon` que permiten lectura/insert con `tenant_id IS NOT NULL`. El estándar exige `TO authenticated` estricto y **cero acceso `anon`** en apps privadas del Hub.

6. **Sin catálogos `_c` ni índices `UNIQUE` parciales**  
   No existen tablas `crm_*_c` para listas cerradas (estados de lead, canales). No hay índices `UNIQUE` parciales del tipo `(empresa_id, codigo) WHERE is_deleted = false`.

## 1.3 Impacto de aplicar la estandarización (a tener en cuenta)

- Renombrar `leads → crm_leads` y `tenant_id → empresa_id` **rompe el adapter actual** (`crmAdapter.js`) y las queries del frontend. Debe actualizarse en el mismo despliegue que la migración.
- RLS estricto sin `anon` invalida la captura pública de leads por formularios anónimos; deberá moverse a Edge Function con `service_role` o a `authenticated`.
- Los índices `UNIQUE` parciales fallarán si ya existen duplicados en datos reales; verificar antes de aplicar.

## 1.4 Otros hallazgos menores (fuera de DB)

- `tsconfig` raíz no activa `noUncheckedIndexedAccess` / `exactOptionalPropertyTypes`. Afecta a todo el repo; pendiente de decisión.
- `src/App.tsx` no existe (el shell vive en `CRMPage.jsx`); cosmético frente al estándar.
- Fuga de ruta absoluta `C:\Users\csand\.agents\skills\...` en `dist/assets/BibliotecaPage-*.js` proviene de otra app, no del CRM.

## 1.5 Estado

**NO EJECUTADO.** Este documento solo prepara el borrador. Requiere aprobación explícita ("aplica") antes de tocar Supabase.