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

## Cambio 3 · El Excel abre en la hoja «Gantt»

- `cronogramaExcelService.ts`: la vista del libro se fija **después** de crear la hoja
  Gantt y apunta a su índice (`activeTab`). Antes abría en «Cronograma».
- Sin datos (`Plantilla` limpia) no hay hoja Gantt: el archivo abre en «Cronograma»,
  que es la hoja editable.
- La hoja «Cronograma» no cambia: el import sigue leyendo esa pestaña.

## Cambio 4 · Diseño de la hoja «Gantt»

Cada celda lleva borde fino (`caja()`), de modo que las filas y las columnas quedan
divididas como en una tabla real. Además:

- Título en banda oscura (`#0F172A`) con texto blanco y subtítulo en banda clara.
- Resumen del periodo a la derecha: `19 elementos · sep 2026 a jun 2027`.
- Encabezados azul `#1557C0` con separadores blancos y fila alta (28 pt).
- Cebras suaves (`#F8FAFC` en filas pares) y alto de fila 22 pt.
- Columna del mes actual con fondo azul muy claro (`#EAF2FF`) y borde azul.
- Barra con borde superior e inferior blanco: se ve continua y no borra la división de filas.
- Columna «Estado» con el texto del color de su semáforo.
- Código sangrado según su nivel jerárquico (1, 1.1, 1.1.1).
- Separador grueso entre la tabla y la línea de tiempo.
- Leyenda de estados al pie con celdas de color.
- Preparado para imprimir en horizontal y ajustado a una página de ancho.

## Cambio 5 · Línea de tiempo limpia y columnas de mes anchas

Corrige el «Cambio 4»: la cuadrícula por celda se mantiene **solo** en la tabla
(Código…Estado). La línea de tiempo (columnas de mes) no lleva bordes.

- `cronogramaExcelGantt.ts`: las celdas de mes sin barra ya no llaman a `caja()`
  (`cell.border = {}`). La barra conserva solo el filete blanco arriba y abajo para
  que dos barras seguidas no se junten.
- Ancho de las columnas de mes: **12** (antes 6), desde la columna G hasta el
  último mes del proyecto. El Gantt salía comprimido y perdía la lectura de barras.
- Leyenda al pie rehecha con la referencia de Microsoft Project: una muestra de
  color pequeña (■) y su etiqueta en texto gris, en dos filas bajo la tabla.
  Antes eran bloques de color unidos que parecían una franja.

## Cambio 6 · Orden y nombre del PDF

- `CronogramaView.tsx` → `exportPdfCronograma`: el bloque Gantt pasa a ser la
  **primera hoja**; la tabla de 13 columnas va después, en hoja nueva
  (`page-break-after: always` en el bloque Gantt, sin hueco si no hay Gantt).
- El Gantt de la primera hoja lleva título con el nombre del proyecto y subtítulo
  con `N elementos · <mes inicial> a <mes final>`.
- Nomenclatura única: se agregó `nombreBaseArchivoCronograma(projectName, fechaIso)`
  en `cronogramaExcelService.ts`. Excel descarga
  `Cronograma_<Proyecto>_<aaaa-mm-dd>.xlsx`; el PDF usa el mismo nombre base como
  título del documento, así que al guardar queda `Cronograma_<Proyecto>_<aaaa-mm-dd>.pdf`.
- La plantilla limpia conserva su nombre: `Plantilla_Cronograma_Qaway_Lab_<fecha>.xlsx`.

## Validación

- `npx tsc --noEmit -p src/pages/5-qaway-hub/4-gestor_proyectos/tsconfig.json` → EXIT 0.
- Prueba de pestaña activa con la plantilla real (test temporal, ya eliminado):
  `activeTab` releído del .xlsx = índice de «Gantt» (3). La hoja «Cronograma» sigue
  legible para importar.
- Revalidación con el diseño del Cambio 5 y 6: `typecheck` EXIT 0 y
  `cronogramaExcelGantt.test.ts` 2/2 en verde.
- Test focal `cronogramaExcelGantt.test.ts` → 2/2 en verde:
  - Crea la hoja, pone `oct 2026`, `nov 2026` y `HOY · dic 2026`, pinta la barra del
    rango completo y guarda el avance como 0.4.
  - No crea la hoja cuando ninguna fila tiene fechas.
- Reproducción del error previo de exportación (fórmulas compartidas) con la
  plantilla real en Node: fallaba sin la limpieza y guarda bien con ella.

## Pendiente

- Prueba visual: exportar con datos y abrir el .xlsx y el PDF generados.
- Confirmar en pantalla el ancho 12 de los meses y la leyenda nueva.
- La hoja «Gantt» no se reimporta (el import lee «Cronograma»); es solo lectura para el usuario.
