# 3. Cambios y validación

## Checklist de ejecución

- [x] Aprobación del dueño ("aplica") para ejecutar la migración.
- [x] Script SQL preparado en `docs/.../4-Script_supabase.md` (borrador/propuesta).
- [x] Ejecutar migración en BD (por el dueño) — **EJECUTADO Y VALIDADO** 2026-12-02.
- [x] Migración SQL registrada en `supabase/migrations/20261202120000_rename_campaigns_to_crm_campaigns.sql`.
- [x] Actualizar `crmAdapter.js` L184: `from('campaigns')` → `from('crm_campaigns')`.
- [x] `npm run typecheck` exit 0.
- [x] `grep -rn "from('campaigns')"` en CRM vacío.
- [x] Verificación manual en BD: `crm_campaigns` existe, `campaigns` = NULL, datos preservados.

## Resultado

- **[EJECUTADO Y VALIDADO] 2026-12-02**
- BD: `tabla_nueva = crm_campaigns`, `tabla_vieja = NULL` (verificación OK).
- Código: `crmAdapter.js` L184 → `supabase.from('crm_campaigns')`.
- typecheck exit 0.
- grep `from('campaigns')` vacío en CRM.
- Migración registrada en `supabase/migrations/20261202120000_rename_campaigns_to_crm_campaigns.sql`.
- dist: limpio (verificado una vez, 2026-12-02). No se requiere acción.