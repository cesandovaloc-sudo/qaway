# 6 · Gantt en las descargas (Excel y PDF)

**Fecha:** 2026-12-13
**Alcance:** App específica (Gestor de Proyectos · Cronograma). No toca la BD ni otras apps.
**Estado:** implementado y `typecheck` OK. **No probado en pantalla por el agente.**

## Motivo

Las dos descargas del panel de cronograma entregaban solo tablas. El panel es un
Gantt, así que la línea de tiempo debe salir también al descargar:

- `Exportar → Exportar a Excel`: entregaba la tabla oficial de 13 columnas.
- `Exportar → Imprimir / Exportar PDF`: entregaba la tabla con KPIs.

## Cambio 1 · Hoja «Gantt» en el Excel

- Archivo nuevo: `src/services/cronogramaExcelGantt.ts` → `agregarHojaGantt(wb, filas, { titulo, hoyIso })`.
- Se agrega **solo** cuando se exporta con datos (`includeData && items.length > 0`).
- La hoja **Cronograma no se toca**: sigue siendo la que lee `readSheetTable(['Cronograma'])`
  al importar, así que el archivo se puede volver a subir igual que hoy.
- Columnas: Código, Nombre, Inicio, Fin, Avance, Estado, y una columna por mes,
  desde el mes más temprano hasta el más tardío.
- Cada fila pinta sus meses con el color de su estado: verde completado, azul en
  curso, ámbar en proceso, rojo con retraso, gris pendiente.
- El encabezado del mes actual se marca `HOY · <mes> <año>`.
- Encabezado azul `#1557C0` (igual que la hoja Cronograma), sin cuadrícula,
  panel congelado en la columna Estado.
- Filas sin fecha de inicio o fin se omiten: no se dibuja una barra falsa.

## Cambio 2 · Bloque Gantt en el PDF

- En `modules/cronograma/CronogramaView.tsx` → `exportPdfCronograma`.
- Después de la tabla se agrega un bloque con su propia escala de meses:
  una fila por registro, código y nombre a la izquierda, barra a la derecha en la
  posición real según `start` y `end`.
- Barra con relleno blanco translúcido proporcional al avance (`progress`).
- Línea vertical azul de **Hoy** cuando la fecha actual cae dentro del rango.
- Leyenda de estados con los mismos colores del panel.
- Arranca en página nueva (`page-break-before: always`) para no partir la tabla.

## Validación

- `npx tsc --noEmit -p src/pages/5-qaway-hub/4-gestor_proyectos/tsconfig.json` → EXIT 0.
- Test focal nuevo `cronogramaExcelGantt.test.ts` → 2/2 en verde:
  - Crea la hoja, pone `oct 2026`, `nov 2026` y `HOY · dic 2026`, pinta la barra del
    rango completo y guarda el avance como 0.4.
  - No crea la hoja cuando ninguna fila tiene fechas.
- Reproducción del error previo de exportación (fórmulas compartidas) con la
  plantilla real en Node: fallaba sin la limpieza y guarda bien con ella.

## Pendiente

- Prueba visual: exportar con datos y abrir el .xlsx y el PDF generados.
- La hoja «Gantt» no se reimporta (el import lee «Cronograma»); es solo lectura para el usuario.
