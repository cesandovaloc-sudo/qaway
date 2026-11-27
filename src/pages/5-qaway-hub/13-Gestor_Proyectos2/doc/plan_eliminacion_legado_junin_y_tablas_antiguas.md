# Plan de Erradicación de Semillas Locales (DRE Junín) y Retiro de Tablas Antiguas

**Fecha:** 2026-11-27  
**Alcance:** `13-Gestor_Proyectos2` (`src/modules/`, `src/shared/`, `src/services/` y tablas Supabase)  
**Regla rectora:** Ningún tenant, usuario ni administrador de plataforma debe visualizar datos semilla locales de DRE Junín, Pasco ni catálogos estáticos cuando falten datos; todo dato operativo debe provenir exclusivamente de Supabase (`gp_*`) o mostrarse vacío (`[]`).

---

## 1. Diagnóstico Verificado (Por qué NO se pueden borrar aún las tablas antiguas)

Antes de eliminar tablas antiguas en Supabase, se verificó el estado real en `src/services/`:

| Tabla antigua actual | Tabla nueva `gp_*` | Estado actual en código (`src/`) | Riesgo si se borra hoy |
|---|---|---|---|
| `gestor_cronograma_items` | `gp_nodos_edt` | `gestorCronogramaService.ts` lee/escribe en `gestor_cronograma_items`. `gp_nodos_edt` tiene **0 referencias en `src/`**. | **Rompe Cronograma y EDT de Reportes** |
| `gestor_proyectos` | `gp_proyectos` | `gestorProjectService.ts` aún usa `gestor_proyectos` junto con `gp_proyectos`. | **Rompe selector/gestión de proyectos** |
| `gestor_unidades` | `gp_sedes` | `gestorOrganizacionService.ts` prioriza `gp_sedes`, pero cae a `gestor_unidades` si `gp_sedes` está vacía. | **Rompe sedes de tenants sin `gp_sedes`** |
| `territory_ugel_monitoring` | *(pendiente cutover `gp_*`)* | `territoryMonitoringService.ts` lee/escribe directamente en `territory_ugel_monitoring`. | **Rompe tablero analítico territorial** |

---

## 2. Inventario de Archivos con Semillas Locales (`DRE_JUNIN` / `INITIAL_JUNIN` / `sedesCatalogSeeds`)

Búsqueda verificada en `src/`:

1. `src/modules/reportes-modelo/territory-reporter/TerritoryReporterV2View.tsx` (`INITIAL_JUNIN_UGELS_V2`, `INITIAL_PASCO_UGELS_V2`, etc.)
2. `src/modules/cronograma/CronogramaGanttView.tsx`
3. `src/modules/agenda/Reuniones2View.tsx` y `src/modules/agenda/sedesCatalogSeeds.ts`
4. `src/modules/reportes/Reportes2View.tsx`, `src/modules/reportes/sedesCatalogSeeds.ts` y `src/modules/reportes/territory-reporter/TerritoryReporterV2View.tsx`
5. `src/modules/tareas/Tareas2View.tsx` y `src/modules/tareas/sedesCatalogSeeds.ts`
6. `src/modules/resumen/ResumenView.tsx`
7. `src/modules/modulo-modelo/ModuloModeloView.tsx`
8. `src/shared/cronograma-core/edtPmbokModel.ts` y `src/shared/cronograma-core/wbsHierarchy.ts`

*(Nota: `src/modules/reportes-modelo/ModuloModeloView.tsx` ya fue limpiado de `DRE_JUNIN_DOTACION_2027_EDT` y `ALL_SEDES_EDT_ITEMS`.)*

---

## 3. Orden Seguro de Ejecución

### Fase A · Erradicar semillas locales de Junín/Pasco en Frontend
- Eliminar `INITIAL_JUNIN_*`, `INITIAL_PASCO_*`, `DRE_JUNIN_DOTACION_2027_EDT` como fallback de datos y las copias locales de `sedesCatalogSeeds.ts`.
- Si Supabase devuelve `0` registros para un proyecto/tenant (incluyendo admin de plataforma), mostrar estado vacío (`[]`) en lugar de inyectar datos locales de Junín.

### Fase B · Cutover de Servicios (`src/services/`) a `gp_*`
1. Migrar `gestorCronogramaService.ts` de `gestor_cronograma_items` → `gp_nodos_edt` (`nodo_padre_id`, `is_entregable`, `wbs_code`, `sede_unidad_id`).
2. Migrar `gestorProjectService.ts` 100% a `gp_proyectos`.
3. Verificar que todos los tenants tengan sus sedes en `gp_sedes` y retirar el fallback `gestor_unidades`.

### Fase C · Retiro de Tablas Antiguas en Supabase
- **Únicamente después** de validar Fase A y Fase B sin errores ni lecturas heredadas: archivar/eliminar `gestor_cronograma_items`, `gestor_unidades`, `gestor_proyectos` y `territory_ugel_monitoring` en Supabase.
