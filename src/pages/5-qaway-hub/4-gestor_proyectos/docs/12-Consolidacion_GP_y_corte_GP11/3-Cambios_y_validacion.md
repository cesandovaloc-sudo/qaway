# 3. Cambios y Validación — Consolidación GP y Cutover `gp_sedes`

## Acreditación de Migraciones SQL
- **`supabase/migrations/20261202000000_cutover_gp_sedes_drop_gestor_unidades.sql`**
  - **Estado:** **[EJECUTADO Y VALIDADO]** (2026-12-02, proyecto `qrusdsqgygfolxfrafyd`).
  - **Resultado:** `gestor_unidades` y `gestor_unidad_miembros` eliminadas (`DROP TABLE`); datos migrados a `gp_sedes` (269 filas) y `gp_sede_miembros` (7 registros); Edge Functions `invite-user` y `admin-provision-user` desplegadas; 47/47 pruebas unitarias (`organizacionSeguridad.test.ts` + `organizacionEscritura.test.ts`) y flujo UI en `/hub/gestor_proyectos/configuracion` validados sin errores de consola ni HTTP 400/500.

## Limpieza de residuos del cutover (2026-12-08)

- **Motivo:** una auditoría del módulo reportó "unificación de Sedes sobre `gestor_unidades`" como pendiente, cuando esa tabla ya no existe desde el 2026-12-02. La causa fueron comentarios de cabecera y un borrador SQL que seguían describiendo el esquema anterior.
- **Nivel App — comentarios corregidos (solo texto, sin lógica):**
  - `src/services/organizacionEscritura.ts`: cabecera ahora declara `gp_sedes` como única fuente y la unicidad de código se verifica contra `gp_sedes.codigo` (antes citaba `public.gestor_unidades` y `uq_gestor_unidades_code`).
  - `src/services/organizacionJerarquia.ts`: "bosque de `gestor_unidades`" → "bosque de `gp_sedes`"; se retiró el conteo fijo "251 seeds" (dato histórico).
  - `src/services/organizacionJerarquiaLectura.ts`: "Lectura jerárquica de `gestor_unidades`" → `gp_sedes`.
  - `src/modules/sedes/SedesGeneralView.tsx`: comentario "(gestor_unidades)" → "(gp_sedes)".
- **Nivel App — borrador SQL marcado:** `supabase/03_gestor_unidades.sql` pasa a **[SUPERADO — NO EJECUTAR]**, con la migración de cutover como referencia; se conserva como registro histórico, no se borra.
- **Residuo intencional (no se toca):** el mensaje de error `MIGRACION_0005_PENDIENTE` en `organizacionEscritura.ts` nombra el archivo `20261202000000_cutover_gp_sedes_drop_gestor_unidades.sql` para que el operador aplique la migración correcta.
- **Residuo de tipos encontrado al validar (preexistente, no del cutover):** `src/modules/sedes/SedesView.tsx` comparaba `viewMode === 'general'` en 3 puntos (6295, 6371, 6381), pero `'general'` no existe en la unión de modos de la vista (el modo de la presentación general de sedes es `'portada'`, mismo renderizador que ya lo usa en la línea 6067). El archivo estaba limpio en git: el error venía del commit `ccbf295a`. Las 3 ramas estaban muertas y se restauraron a `'portada'`, sin cambiar diseño ni lógica nueva.
- **Verificación:**
  - `grep -rn "gestor_unidad" src` → 0 consultas; solo el nombre del archivo de migración en el error citado y referencias en pruebas.
  - `grep -rn "from('gestor_unidades')\|gestor_unidad_miembros" src` → sin coincidencias.
  - `npm run typecheck` (sub-app `4-gestor_proyectos`, `tsc -b`) → **exit 0, sin errores** (antes de esta tanda fallaba con los 3 TS2367 de `SedesView.tsx`).

## Cambios de Código (T1 — Corte de rutas GP 11)
- **Nivel Web (`src/router/AppRouter.jsx`):**
  - Eliminado el lazy import `GestorProyectoEliminarPage` (`11-gestor-de-proyectos/GestorProyectosAppPage`).
  - Redirigidas `/hub/proyectos/*`, `/hub/proyectos`, `hub/proyectos/*`, `hub/proyectos`, `LegacyGestorVerdeRedirect` y `/hub/gestor_proyecto_eliminar` hacia `/hub/gestor_proyectos`.
- **Nivel App (`13-Gestor_Proyectos/docs/`):**
  - Carpeta `src/pages/5-qaway-hub/13-Gestor_Proyectos/docs/` agregada a `.gitignore` raíz.

## Cambios de Código (T3 — Limpieza de servicios muertos en GP 11)
- **Nivel App (`11-gestor-de-proyectos/src/services/`):**
  - Eliminados 4 archivos sin consumidores internos (`0` imports): `categoryService.ts`, `movementService.ts`, `pricingRulesService.ts`, `productPriceService.ts`.
  - Intactos: `projectsService.ts` y `5-gestor-de-proyectos`.

## Decisiones de Arquitectura y Estándar (T4 y T5)
- **T4 (Opción A aprobada):** `5-gestor-de-proyectos` (`ProjectTimelineViewerPage` en `portal/:slug`, `proyectos/recorrido/:slug` y `hub/gestor-proyectos/:serviceType/:projectSlug`) se mantiene aislado como Portal Público del Cliente (`.qw-gestor-root`), sin mezclarse con el shell privado de `13-Gestor_Proyectos`. En evolución futura a BD, leerá de `gp_proyectos`.
- **T5 (Estándar documentado):** Regla de nomenclatura registrada en `4-Estandar_nomenclatura_tablas.md` (`<app>_<entidad>_c`, `<app>_<entidad>`, compartidas nombre limpio).
