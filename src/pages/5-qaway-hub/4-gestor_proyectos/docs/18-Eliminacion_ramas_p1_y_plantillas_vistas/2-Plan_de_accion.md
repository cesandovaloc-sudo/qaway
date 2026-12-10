# Plan de acción — Eliminación de ramas `p1`, plantillas locales y `cronogramaPerspective`

Fecha: 2026-12-08

## Alcance

- **Nivel App específica (`4-gestor_proyectos`):**
  1. Filtrar nodos maestros en SQL dentro de `fetchGpNodosEdt(projectId, { maestroOnly: true })` (`gestorCronogramaService.ts`).
  2. Agregar guardia anti-ciclos en `getDepth` dentro de `computeWbsHierarchy` (`wbsHierarchy.ts`).
  3. Retirar `cronogramaPerspective`, `manualPerspective` y `setCronogramaPerspective` de `App.tsx` para que `CronogramaView` sea visible en `/cronograma` independientemente del rol.
  4. Retirar la reconciliación contra `MASTER_INITIAL_ITEMS` / `SEDES_INITIAL_ITEMS`, las ramas `p1` y las guardas de `perspective` en la carga desde Supabase en las 6 vistas (`CronogramaView`, `SedesView`, `TareasView`, `EquipoView`, `AgendaView`, `ResumenView`).
  5. Validar con `npm run typecheck` y `git grep` (sin `npm run build` ni mutaciones de BD).
