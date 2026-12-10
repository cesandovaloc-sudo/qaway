# 4 · Apertura del dominio de tipos de sede

Fecha: 2026-12-08 · Rama `main-web` · Ámbito: App Gestor de Proyectos (Web/BD compartida no modificada).

## Verificación previa (dato del tenant)

Consulta de solo lectura sobre `gp_sedes`:

| `empresa_id` | Sedes | `metadata.origen_unit_type` |
|---|---|---|
| `8bbc04cb-f030-48cc-904e-954c5b5af813` | 252 | 251 con `dre`/`ugel` |
| `cafdbee3-dcb3-46cc-8d1e-26bb75982189` | 17 | solo `central`, `jefatura`, `oficina` |

Conclusión: los valores `dre`/`ugel` existen **únicamente como metadata de las filas del primer tenant**. El cutover del 2026-12-02 ya normalizó `tipo_codigo` a `sede_operativa`; por eso **no se requiere migración de datos ni borrar metadata**. El dato se queda donde corresponde: dentro de `gp_sedes`.

## Cambio estructural aplicado

1. `gestorOrganizacionService.ts`: `GestorUnitType` pasa a dominio abierto (`| (string & {})`); `TIPO_CODIGO_POR_UNIDAD` traduce solo tipos genéricos y lo desconocido cae en `'otra'`.
2. `organizacionEscritura.ts`: `DOMINIO_UNIT_TYPE` queda en `central, oficina, jefatura, departamento, operativa, obra, sucursal, tienda, other`; `mapearTipoCodigoSede` deja de conocer tipos de cliente.
3. `organizacionPlantillas.ts`: `CLAVES_SEDES_EXTERNAS` sin claves de cliente.
4. Seis vistas (`cronograma`, `equipos`, `resumen`, `sedes`, `agenda`, `tareas`): `getSedeType` devuelve `central | sede | null`; `isSedeItem`/`isSedeOnlyItem` se basan en `unitType`/`sede`, no en nombres; se retiraron `resolveDefaultGestor` (personas fijas), los arreglos `LOCATION_HIERARCHY`/`REGION_OPTIONS`, las semillas `REU-*` y las referencias `comp-1-dre-ancash`.
5. Perspectiva renombrada `territorial` → `sedes` (App, header, 6 vistas) y clases CSS `territorial-*` → `sedes-*`, `ugel-grid-*` → `sedes-grid-*`, `table-row-ugel` → `table-row-sede`. Efecto: se reinicia una vez la configuración guardada en `localStorage` de esas vistas (solo preferencias de UI).
6. UI/servicios sin terminología de cliente: `SedesGeneralView` (matriz/sede), `SedeNuevaModal` (`regional`/`operativa`, sin región por defecto), `ReportesView` (filtro por unidad), `OrganizacionTab`/`PermisosTab` (clasificación por `unitType`), `geminiRAGService` (personas genéricas, sin MINEDU/DOT Junín), `cronograma-core` (predicado legado sin nombres de tareas) y validación de sede con dominio abierto.

## Corrección funcional incluida

`ReportesAnalyticsCanvas.tsx` usaba `esDigerePrincipal`, variable inexistente protegida por `@ts-nocheck`: al abrir Reportes el panel analítico lanzaría `ReferenceError`. Ahora los gráficos (avance por hito, dona de estados, tendencia) se calculan desde los hitos reales de `gp_nodos_edt`. **Pendiente:** retirar `@ts-nocheck` de ese archivo; requiere una pasada de tipado que no se ejecutó en esta tanda.

## Validación

| Comprobación | Resultado |
|---|---|
| `npm run typecheck` | EXIT=0, 0 errores |
| `vitest run` (5 archivos: validations, organizacionEscritura, organizacionSeguridad, organizacionJerarquia, gestorEquipoService) | 70/70, EXIT=0 |
| Grep `\bdre\b\|\bugel\b` en `src` | 1 coincidencia: aserción negativa del test de neutralidad del organigrama |
| Grep `MINEDU` | 1 coincidencia: misma aserción negativa del test |

No se ejecutó `build` ni se abrió la interfaz. Los cambios de CSS y de iconos de sede no se verificaron visualmente.

## SQL

Ninguno. No se modifica ni se borra información en `gp_sedes`.
