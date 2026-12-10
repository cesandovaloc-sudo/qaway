# 3. Cambios y Validación — Limpieza profunda de shims y archivos muertos

**Fecha:** 2026-12-02

---

## 1. Cambios aplicados

1. **Eliminados 2 archivos sin consumidores (`0` imports en `src/`):**
   - `src/components/PanelCicloVidaProyecto.tsx`
   - `src/shared/equipos/mockData.ts`
2. **Eliminadas 3 copias duplicadas de test:**
   - `src/modules/cronograma/scheduleMetrics.test.ts`
   - `src/modules/equipos/scheduleMetrics.test.ts`
   - `src/modules/resumen/scheduleMetrics.test.ts`
   *(Fuente única conservada: `src/shared/cronograma-core/scheduleMetrics.test.ts`).*
3. **Eliminados 16 shims re-exportadores y actualizados sus imports directos a `../../shared/cronograma-core/*`:**
   - `src/modules/agenda/`: `wbsHierarchy.ts`, `edtPmbokModel.ts`, `scheduleMetrics.ts`, `regionalCoordinationModel.ts`, `sedesCatalogSeeds.ts`
   - `src/modules/tareas/`: `wbsHierarchy.ts`, `edtPmbokModel.ts`, `scheduleMetrics.ts`, `regionalCoordinationModel.ts`, `sedesCatalogSeeds.ts`
   - `src/modules/cronograma/`: `wbsHierarchy.ts`, `edtPmbokModel.ts`, `scheduleMetrics.ts`
   - `src/modules/resumen/`: `wbsHierarchy.ts`, `edtPmbokModel.ts`, `scheduleMetrics.ts`

---

## 2. Validación

* **`npx tsc --noEmit`:** ejecutado en `13-Gestor_Proyectos` tras los cambios finales, código de salida `0` (sin errores).
