# 1. Diagnóstico — Errores recurrentes al crear apps en Qaway Hub

**Fecha:** 2026-12-02  
**Alcance:** Todas las aplicaciones bajo `src/pages/5-qaway-hub/` (estándar general de nacimiento).

---

## Por qué nace este estándar

Al consolidar y sanear `13-Gestor_Proyectos`, se detectaron patrones de deuda técnica que se repiten cuando una app nace sin estructura cerrada desde el día 0:

1. **Clonación de módulos en lugar de composición:** copiar carpetas enteras genera vistas paralelas (`*2`, `reuniones2Calendar.css`, `CronogramaKanbanView` dentro de `agenda/`) y shims temporales que nunca se limpian.
2. **Archivos muertos y duplicados:** copias de tests (`scheduleMetrics.test.ts`), mocks locales (`mockData.ts`) y componentes huérfanos acumulados sin consumidores.
3. **Rutas y slugs acoplados a nombres internos:** URLs con `/gantt/elemento/` o sufijos `2` hardcodeados en múltiples archivos en vez de vivir en `src/config/routes.ts`.
4. **Guardado y Undo/Redo inconsistentes:** módulos con auto-save, otros con botón manual, fichas/drawers que suben directo a Supabase ignorando `modoSync === 'manual'` y toolbars inertes sin Undo/Redo real.
5. **Falta de capas `validations/`, `config/` y `tests/` desde el origen:** validaciones dispersas en formularios y cobertura parcial aplicada solo a 2 o 3 módulos de ejemplo en lugar del 100%.
6. **Documentación y skills dispersas:** carpetas duplicadas (`doc/`, `doc2/`), archivos `.md` sueltos o rutas absolutas del home filtradas al bundle.
