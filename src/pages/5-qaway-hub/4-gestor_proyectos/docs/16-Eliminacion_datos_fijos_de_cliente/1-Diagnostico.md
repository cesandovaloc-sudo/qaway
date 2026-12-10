# Diagnóstico — datos fijos de cliente en código

Fecha: 2026-12-08
Alcance: App específica `4-gestor_proyectos` (frontend). No toca BD compartida ni migraciones.

## Motivo

El código conservaba valores numéricos de un cliente concreto (conteos del catálogo
nacional y de entidades territoriales) incrustados en la UI y en los fixtures de pruebas.
Esos valores no describen el comportamiento del sistema: describen un estado histórico de
los datos. Deben vivir únicamente en la documentación, nunca en `src/`.

## Hallazgos

| # | Ubicación | Qué era | Riesgo |
|---|---|---|---|
| 1 | `CronogramaView`, `EquipoView`, `ResumenView`, `SedesView` | `countTerritorial \|\| 251` en el pie de paginación | Si la consulta devolvía 0, la UI mostraba un total ajeno a la BD |
| 2 | `AgendaView`, `CronogramaView`, `EquipoView`, `ResumenView`, `SedesView`, `TareasView` | Comentarios que citaban el valor fijo anterior | Rastro histórico en el código |
| 3 | `organizacionEscritura.test.ts` | `crearSemillas251()` y aserciones atadas a 251 filas | El fixture replicaba datos de producción y cualquier cambio real rompía las pruebas por el número, no por la lógica |
| 4 | `organizacionSeguridad.test.ts` | `Array.from({ length: 251 })` y aserciones `toBe(251)` | Igual que el anterior |

## Fuera de alcance (detectado y no modificado)

- `Mostrando 1–28 de 28 entidades y unidades asignadas` (Cronograma, Equipo, Resumen, Sedes):
  texto fijo sin fuente de datos asociada. En Cronograma, Equipo y Resumen la vista
  `portada` no se renderiza en perspectiva territorial; en Sedes sí (monta `SedesGeneralView`).
  No existe hoy una variable con el conteo de "entidades", por lo que sustituirlo exige
  decidir la fuente (ver `2-Cambios_y_validacion.md`, pendiente).
- Lógica y etiquetas DRE / UGEL / macrorregiones de la vista territorial: es el modelo de
  dominio de la vista (tipos `tipo_codigo`, agrupación y mapa), no documentación ni historia.
  No hay ningún botón ni control con el nombre de la tabla retirada.
