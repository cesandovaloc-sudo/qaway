# Cambios y validación — eliminación de datos fijos de cliente

Fecha: 2026-12-08
Estado: aplicado en código, validado con typecheck + pruebas enfocadas.

## Cambios aplicados

### 1. Conteo territorial sin valor por defecto

Se eliminó el fallback numérico en el pie de paginación de:

- `src/modules/cronograma/CronogramaView.tsx`
- `src/modules/equipos/EquipoView.tsx`
- `src/modules/resumen/ResumenView.tsx`
- `src/modules/sedes/SedesView.tsx`

Antes: `countTerritorial || 251`. Ahora: `countTerritorial` (derivado de `unidades.length`).
Si la BD no tiene unidades, el pie muestra 0; ya no aparece un total que no existe en datos.

### 2. Comentarios históricos

En Agenda, Cronograma, Equipo, Resumen, Sedes y Tareas el comentario del conteo territorial
pasó a: «conteo territorial DINÁMICO desde la BD (sin valores fijos en el UI; la BD puede
ganar/perder unidades)». Se retiró toda mención al número anterior.

### 3. Fixtures de pruebas

- `src/services/organizacionEscritura.test.ts`: `crearSemillas251()` → `crearSemillasCatalogo()`
  con `TOTAL_CATALOGO = 8`; las aserciones usan la constante (incluido el fallback de orden y
  el total `TOTAL_CATALOGO + 2` con las dos filas de tenant). Los textos de prueba ya no
  citan el tamaño real del catálogo.
- `src/services/organizacionSeguridad.test.ts`: `Array.from({ length: TOTAL_CATALOGO })` y
  aserciones con la misma constante.

La cobertura no cambia: el tamaño del catálogo es irrelevante para lo que se prueba
(integridad del catálogo, aislamiento de tenant, unicidad, compensación de lotes).

## Validación

| Comprobación | Resultado |
|---|---|
| `npm run typecheck` | EXIT=0 |
| `grep -rn "251" src` (excluyendo color `rgba(251,…)`, coordenadas SVG y el nombre del archivo de migración) | sin resultados |
| `npx vitest run organizacionEscritura.test.ts organizacionSeguridad.test.ts` (desde la raíz del repo, que es donde vive `vite.config.js`) | 47/47 pruebas aprobadas, EXIT=0 |

Nota: ejecutar `vitest` desde la carpeta de la sub-app falla porque la configuración raíz
resuelve `src/test/setup.ts` contra el cwd; es una limitación del entorno de pruebas, no de
estos cambios.

## 4. Retiro del pie fijo `Mostrando 1–28 de 28 …`

Decisión aplicada: opción (a). Se eliminó la rama fija en las cuatro vistas que la tenían
(Cronograma, Equipo, Resumen y Sedes); la portada usa ahora el mismo pie dinámico que el
resto de vistas, calculado con `shown.length`, `countTerritorial` e `items.length`.

## 5. Terminología genérica (sin DRE / UGEL / territorial)

Se sustituyó el vocabulario de dominio en textos visibles y comentarios del módulo:

- Subtítulos de módulo en `src/types.ts` («Seguimiento de sedes y unidades en tiempo real.»,
  «Padrón operativo y equipos de trabajo.», «Consolidado de informes del proyecto.»,
  «Consolidado de informes y analítica del proyecto.»).
- Títulos, `title`, `placeholder`, etiquetas, mensajes de validación y encabezados de mapa,
  reportes y tableros: «Cobertura por región», «Panel regional», «Tablero analítico»,
  «Analítica operativa», «Gestor de campo», «Frente operativo», «Sedes y unidades operativas»,
  «Vista de cobertura», «Avance por unidad», «TOTAL DE UNIDADES», etc.
- Comentarios de servicios, modelos y vistas (incluido `gestorEquipoService.ts`).
- El mensaje de validación «El tipo de sede debe ser dre o ugel.» pasó a «El tipo de sede no
  es válido.».

Se conservaron, de forma deliberada, los valores de datos que ya existen en la base:
`tipo_codigo` / `unitType` con valores `'dre'` y `'ugel'`, los nombres de sede que llegan de
`gp_sedes` y los catálogos semilla regionales. Renombrarlos requiere una migración de datos
en Supabase y una nueva versión del contrato de lectura; no se tocaron en este pase para no
romper la clasificación de las 269 sedes cargadas en el cutover del 2026-12-02.

## Validación (pase genérico)

| Comprobación | Resultado |
|---|---|
| `npm run typecheck` | EXIT=0 |
| `npx vitest run validations.test.ts organizacionEscritura.test.ts organizacionSeguridad.test.ts` (desde la raíz del repo) | 51/51 pruebas aprobadas, EXIT=0 |
| Búsqueda de `1–28 de 28` en `src` | sin resultados |
