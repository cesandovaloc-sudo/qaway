# Cambios y validación — Eliminación de ramas `p1`, plantillas locales y `cronogramaPerspective`

Fecha: 2026-12-08  
Estado: aplicado en código y validado con `npm run typecheck` + `git grep`.

## Cambios aplicados

1. **Servicio y jerarquía WBS (base del relevo):**
   - `src/services/gestorCronogramaService.ts`: `fetchGpNodosEdt` con `maestroOnly` filtra en SQL (`sede_unidad_id IS NULL`, `sede_texto IS NULL`, y `legacy_source_id` sin `%-unit-%` ni `pt-1.6-%`).
   - `src/shared/cronograma-core/wbsHierarchy.ts`: guardia anti-ciclos (`visiting`) en `getDepth` dentro de `computeWbsHierarchy`.
2. **`src/App.tsx`:**
   - Eliminados `manualPerspective`, `setCronogramaPerspective`, `cronogramaPerspective` y la guarda `cronogramaPerspective === 'maestro'` en `CronogramaView`.
3. **Vistas (`CronogramaView.tsx`, `SedesView.tsx`, `TareasView.tsx`, `EquipoView.tsx`, `AgendaView.tsx`, `ResumenView.tsx`):**
   - `loadProjectItems` lee únicamente caché limpia del proyecto/tenant (`[]` si no hay datos, sin semillas locales ni ramas `p1`).
   - El `useEffect` de Supabase en `CronogramaView`, `SedesView`, `TareasView`, `EquipoView` y `ResumenView` consulta `fetchCronogramaFromSupabase(projectId, { maestroOnly: isMaestro })`, normaliza `parentId` contra los IDs reales recibidos, aplica `computeWbsHierarchy` y deja `[]` cuando la BD devuelve 0 filas.
   - Eliminada la reconciliación contra `MASTER_INITIAL_ITEMS` / `SEDES_INITIAL_ITEMS` en carga y en el `useEffect` de dependencias.

## Validación

| Comprobación | Resultado |
|---|---|
| `npm run typecheck` (raíz del repo) | EXIT=0 (`tsconfig.json` + `tsconfig.crm.json`) |
| `git grep -n "cronogramaPerspective\|=== 'p1'\|!== 'p1'\|pt-2.1-unit-001"` | Sin coincidencias |
| `git grep -n "comp-11"` | Solo en `OFFICIAL_WBS_DEPENDENCIES` (6 vistas) |
