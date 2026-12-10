# Cambios y validación — retiro de catálogos semilla de cliente

Fecha: 2026-12-08
Estado: aplicado en código, validado con `typecheck` y pruebas enfocadas.

## Archivos eliminados

- `Bases de Datos/geocoding/New/mineduUnidades.ts` (2.040 líneas de unidades MINEDU).
- `src/shared/cronograma-core/sedesCatalogSeeds.ts`
- `src/modules/cronograma/sedesCatalogSeeds.ts`
- `src/modules/cronograma/regionalCoordinationModel.ts` (duplicado)
- `src/modules/resumen/regionalCoordinationModel.ts` (duplicado)
- `src/modules/reportes/territory-reporter/` (vista, modal y servicio de `territory_ugel_monitoring`)

## Cambios

### Catálogo EDT
`edtPmbokModel.ts` pasó de 1.161 a 276 líneas: se retiró `DRE_JUNIN_DOTACION_2027_EDT` y quedó
`CATALOGO_EDT_REFERENCIA: OfficialEdtReferenceRow[] = []`. Los nodos EDT se leen por proyecto
desde `gp_nodos_edt`.

### Sedes
`MASTER_INITIAL_ITEMS` / `TERRITORIAL_INITIAL_ITEMS` parten vacíos; se eliminó la inyección de
`ALL_SEDES_EDT_ITEMS` y el Set `baseEdtIds` en Cronograma, Equipo, Resumen, Sedes y Módulo Modelo.

### Regiones
`regionalCoordinationModel.ts` (compartido) quedó con `MULTI_REGION_VALUE`, `RegionGroup`,
`buildRegionGroups()` y `normalizeRegionKey()`. Las vistas construyen `regionGroups` con las
regiones de las sedes cargadas y `regionesProyecto` a partir de ese grupo. Se retiraron
`MACROREGIONES`, `REGIONES_PROYECTO`, `REGIONAL_NODE_SEEDS`, `MACROREGIONES_NACIONAL`,
`getRegionalSeed`, `getRegionCoordinador` y `getMacroById`.

### Reportes
La pestaña «Analítica» y el reporte por unidad se retiraron. `ReportesAnalyticsCanvas` recibe
`items` (nodos EDT reales) y construye la tabla `milestones`; se eliminaron los hitos fijos y el
gate por tenant.

### Tenant y personas
- `gestorTareasLocalService.ts`: sin `TENANT_MINEDU_PRINCIPAL`; clave local siempre por tenant.
- `gpTareasService.ts`: sin migración del storage global legado.
- Seis vistas: sin `GESTOR_OPTIONS`, `GESTOR_COLORS` ni `getPersonInstitutionalRole` con nombres demo.
- `AsignarTareaDrawer`: el responsable se elige entre los gestores del proyecto.

## SQL pendiente (no ejecutado)

La app ya no consulta `territory_ugel_monitoring`. El retiro físico de la tabla queda como
propuesta para ejecución autorizada:

```sql
-- [PENDIENTE — NO EJECUTADO]
-- Retiro de la tabla legada del reporte por unidad (MINEDU).
-- Verificar antes que ningún otro módulo del Hub la consuma.
DROP TABLE IF EXISTS public.territory_ugel_monitoring;
```

## Validación

| Comprobación | Resultado |
|---|---|
| `npm run typecheck` (sub-app) | EXIT=0 |
| `npx vitest run validations.test.ts organizacionEscritura.test.ts organizacionSeguridad.test.ts` (raíz del repo) | 51/51, EXIT=0 |
| `grep -rn "territory_ugel_monitoring" src` | sin resultados |
| `grep -rn "MACROREGIONES\|REGIONAL_NODE_SEEDS\|GESTOR_OPTIONS\|esTenantMineduPrincipal" src` | sin resultados |
| Referencias `territorial|macrorregi|DRE|UGEL` en `src` | 1.249 → 590 |

Las 590 restantes son el contrato de datos ya persistido: `unitType`/`tipo_codigo` con `'dre'` y
`'ugel'`, la detección por nombre de sede y los nombres que llegan de `gp_sedes`. Requieren
migración de datos para desaparecer del código.

## Pendientes fuera del retiro

- Renombrar `tipo_codigo`/`unitType` y los nombres persistidos en `gp_sedes` (migración).
- `Bases de Datos/` conserva hojas de cálculo y geocodificación MINEDU sin uso en `src`
  (no se eliminaron en este pase).
- `supabase/01..10_gestor_*.sql` son borradores legados `gestor_*`; la app no los consume.
