# 2. Plan de Acción — Eliminación de archivos muertos, tests duplicados y shims

**Fecha:** 2026-12-02

1. **Redirigir imports de shims** en `src/modules/{agenda, cronograma, resumen, tareas}/` directamente hacia `../../shared/cronograma-core/{wbsHierarchy, edtPmbokModel, scheduleMetrics, regionalCoordinationModel, sedesCatalogSeeds}` según corresponda.
2. **Eliminar 21 archivos:**
   - 2 archivos sin consumidores (`PanelCicloVidaProyecto.tsx`, `shared/equipos/mockData.ts`).
   - 3 copias redundantes de `scheduleMetrics.test.ts` en `modules/{cronograma, equipos, resumen}/`.
   - 16 shims re-exportadores en `modules/{agenda, tareas, cronograma, resumen}/`.
3. **Validar** con `npx tsc --noEmit` (`0` errores) y registrar cierre en `3-Cambios_y_validacion.md`.
4. **Excepción obligatoria:** las carpetas de imágenes de referencia visual (`DISEÑO FRONT IMAGENES/`, etc.) **no se eliminan** (se conservan como referencia visual fuera de `src/`/`public/` para no viajar a producción/`dist/`).
