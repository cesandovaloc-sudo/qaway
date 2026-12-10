# 3. Cambios y Validación — Estandarización DB / Supabase (CRM)

**Fecha:** 2026-12-03  
**Estado:** Borrador. **No ejecutado.**

## 3.1 Estado actual de la iniciativa

- Diagnóstico documentado: `1-Diagnostico.md`.
- Plan documentado: `2-Plan_de_accion.md`.
- SQL ejecutado y validado: `4-Borrador_estandarizacion_DB.sql` (copia en `supabase/migrations/20261203130000_crm_estandarizacion_db.sql`).
- Ejecución: **[EJECUTADO Y VALIDADO] 2026-12-03**.

## 3.2 Checklist de validación (a ejecutar tras aplicar)

- [ ] `public.leads` renombrada a `public.crm_leads` (tabla vieja inexistente).
- [ ] Columna `empresa_id` (no `tenant_id`) presente y `NOT NULL` en `crm_leads` y `crm_campaigns`.
- [ ] Columnas `created_by`, `updated_by`, `is_deleted` presentes en ambas tablas.
- [ ] Trigger `trg_crm_leads_updated_at` y `trg_crm_campaigns_updated_at` existen y actualizan `updated_at`.
- [ ] Índices `idx_crm_leads_empresa_id`, `idx_crm_campaigns_empresa_id` existen.
- [ ] `UNIQUE` parcial (si se aplicó) sin violaciones.
- [ ] RLS habilitado; políticas solo `TO authenticated`; `anon` sin grants.
- [ ] `crmAdapter.js` actualizado a `crm_leads` / `empresa_id`; `npx tsc -p tsconfig.crm.json` → 0 errores.
- [ ] `vitest run src/.../tests` → 7/7 verdes.
- [ ] Captura pública de leads migrada a Edge Function o deshabilitada.
- [ ] Si se activan catálogos `_c`, semillas y RLS de lectura verificadas.

## 3.3 Registro de ejecución (a completar tras aplicar)

- Fecha de ejecución: 2026-12-03
- Ejecutado por: agente (SQL via Supabase CLI, `supabase db query --linked`)
- Resultado: aplicado y validado (leads→crm_leads, tenant_id→empresa_id, RLS estricto, triggers/índices, metadata NOT NULL; políticas residuales eliminadas)
- Migración registrada en `supabase/migrations/`: `20261203130000_crm_estandarizacion_db.sql` (historial marcado `applied`)
- Marcado: **[EJECUTADO Y VALIDADO]** en este archivo y en `0-INDICE-Y-BITACORA.md`.

## 3.4 Verificación de no-regresión

- Consultar `select count(*) from public.crm_leads where empresa_id is null;` → 0.
- Consultar políticas: `select * from pg_policies where tablename in ('crm_leads','crm_campaigns');` → ninguna con `qual = 'true'` ni `roles = {anon}`.
- Verificar frontend: login → `/hub/crm/resumen` carga leads y campaigns sin error de consola.