# 1. Diagnóstico — Retiro de `territory_ugel_monitoring` hacia Modelo General `gp_*`

**Fecha:** 2026-12-02  
**Rama:** `main-web` (`57075ee1`)  
**Alcance:**
- **Nivel BD / Web compartida:** Tabla heredada `public.territory_ugel_monitoring` (`20261022131500_create_territory_ugel_monitoring.sql`).
- **Nivel App específica (`13-Gestor_Proyectos`):** `src/modules/reportes/territory-reporter/territoryMonitoringService.ts`, `TerritoryReporterV2View.tsx` y `ReporteAvanceUgelModal.tsx`.

## Problemas estructurales detectados
1. **Tabla no multi-tenant ni vinculada al modelo `gp_*`:**
   - Carece de `empresa_id` (`tenants`), `proyecto_id` (`gp_proyectos`), `nodo_edt_id` (`gp_nodos_edt`) y `sede_id` (`gp_sedes`).
2. **RLS permisivo (`USING (true)`):**
   - Las políticas actuales (`"Permitir lectura general territorio"`, `"Permitir insercion territorio"`, `"Permitir actualizacion territorio"`) no validan `empresa_id` ni `gp_empresa_has_role(...)` ni `gp_is_platform_admin()`.
3. **Acoplamiento específico a MINEDU:**
   - Columnas rígidas (`phase1_files`, `phase2_files`, `drive_status`, `directions` con claves fijas `DEI/DEP/DES...`, filtro `region = 'Junín'`, `milestone_code = 'H1.6'`).
   - No permite que otro tenant o proyecto use el mismo reporteador con sus propias sedes (`gp_sedes`), hitos/paquetes (`gp_nodos_edt`) y etapas de verificación.
