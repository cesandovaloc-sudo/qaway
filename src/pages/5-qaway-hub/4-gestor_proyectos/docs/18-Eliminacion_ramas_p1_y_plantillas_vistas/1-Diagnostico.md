# Diagnóstico — Cronograma vacío en `gp_nodos_edt`, ramas `p1` y `cronogramaPerspective`

Fecha: 2026-12-08

## Síntoma

En `/hub/gestor_proyectos/cronograma` (tenant `DIGERE MINEDU`, proyecto `MINEDU · Dotación 2026` / `PRJ-MIN-2027-01`), la vista mostraba `Todos (0)` / `"Cronograma nuevo · Listo para estructurar"` pese a existir **6.704 filas** (`71` maestras y `6.633` de sede) en `public.gp_nodos_edt`.

## Causas raíz

1. **Reconciliación contra plantillas locales vacías (`MASTER_INITIAL_ITEMS` / `SEDES_INITIAL_ITEMS`):** tras el retiro de `CATALOGO_EDT_REFERENCIA` y `ALL_SEDES_EDT_ITEMS`, las constantes `MASTER_INITIAL_ITEMS` y `SEDES_INITIAL_ITEMS` quedaron como `[]`. Al ejecutar `MASTER_INITIAL_ITEMS.map(...)` sobre los datos reales de Supabase, se descartaban las filas recibidas y el estado terminaba en `[]`.
2. **Ramas `p1` y umbrales heredados:** `loadProjectItems` y el `useEffect` de carga desde Supabase contenían validaciones específicas para `p1` (`comp-11`, `pt-2.1-unit-001`, `< 5000`, `>= 5000`) en las 6 vistas (`CronogramaView`, `SedesView`, `TareasView`, `EquipoView`, `AgendaView`, `ResumenView`).
3. **Descarga completa sin filtro SQL en `fetchGpNodosEdt`:** `maestroOnly` descargaba las 6.704 filas (incluyendo `metadata`) en 7 páginas secuenciales bajo un timeout de 12 s antes de filtrar en cliente.
4. **Ciclo potencial en `computeWbsHierarchy`:** `getDepth` en `wbsHierarchy.ts` carecía de guardia contra ciclos (`visiting`).
5. **Ocultamiento por `cronogramaPerspective` en `App.tsx`:** `CronogramaView` estaba condicionado a `cronogramaPerspective === 'maestro'`, ocultando el panel si el rol derivado era `gestor` (`'sedes'`). Además, `EquipoView` bloqueaba su `useEffect` de Supabase con `perspective !== 'maestro'` cuando su valor por defecto es `'equipo'`.
