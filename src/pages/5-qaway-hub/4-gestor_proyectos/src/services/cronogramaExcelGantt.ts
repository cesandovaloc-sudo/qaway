import type ExcelJS from 'exceljs';

/**
 * Hoja "Gantt" del Excel del cronograma.
 *
 * Es una hoja aparte: la hoja "Cronograma" queda intacta para poder reimportar
 * el archivo. Aquí solo se dibuja la línea de tiempo con las mismas fechas,
 * avance y estado del panel.
 *
 * Diseño: columnas de mes anchas (12) para que las barras se lean, cebras
 * suaves, encabezado azul, columna del mes actual resaltada y leyenda de
 * estados al pie. La línea de tiempo NO lleva bordes de celda: así las barras
 * se ven continuas, como en Microsoft Project.
 */

export interface FilaGanttExcel {
  codigo: string;
  nombre: string;
  /** Fecha ISO YYYY-MM-DD. */
  inicio: string;
  fin: string;
  /** 0 a 100. */
  avance: number;
  /** Etiqueta de estado tal como se ve en el panel. */
  estado: string;
}

const MESES_CORTOS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

const COLOR_BARRA: Record<string, string> = {
  Completado: 'FF22C55E',
  Cumple: 'FF22C55E',
  'En curso': 'FF3B82F6',
  'En proceso': 'FFF59E0B',
  'Con retraso': 'FFEF4444',
  Pendiente: 'FF94A3B8',
};

const ESTADOS_LEYENDA = ['Cumple', 'En curso', 'En proceso', 'Con retraso', 'Pendiente'];

const COLOR_TITULO = 'FF0F172A';
const COLOR_BANDA = 'FFE8F1FD';
const COLOR_ENCABEZADO = 'FF1557C0';
const COLOR_ENCABEZADO_MES = 'FF334155';
const COLOR_ENCABEZADO_HOY = 'FF0F172A';
const COLOR_HOY_SUAVE = 'FFEAF2FF';
const COLOR_CEBRA = 'FFF8FAFC';
const COLOR_BLANCO = 'FFFFFFFF';
const COLOR_BORDE = 'FFCBD5E1';
const COLOR_BORDE_SUAVE = 'FFE2E8F0';

function partesFecha(iso: string): { anio: number; mes: number; dia: number } | null {
  const m = String(iso ?? '').trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return null;
  const anio = Number(m[1]);
  const mes = Number(m[2]) - 1;
  const dia = Number(m[3]);
  if (!Number.isFinite(anio) || !Number.isFinite(mes) || !Number.isFinite(dia)) return null;
  if (mes < 0 || mes > 11) return null;
  return { anio, mes, dia };
}

/** Clave absoluta del mes: permite comparar y contar meses sin cruzar años. */
function claveMes(anio: number, mes: number): number {
  return anio * 12 + mes;
}

function nombreMes(anio: number, mes: number): string {
  return `${MESES_CORTOS[mes]} ${anio}`;
}

function colorDeEstado(estado: string): string {
  const limpio = String(estado ?? '').trim();
  return COLOR_BARRA[limpio] || COLOR_BARRA.Pendiente;
}

function relleno(cell: ExcelJS.Cell, argb: string): void {
  cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb } };
}

/** Borde fino en los cuatro lados: da la división visible entre filas y columnas. */
function caja(cell: ExcelJS.Cell, argb = COLOR_BORDE_SUAVE, style: ExcelJS.BorderStyle = 'thin'): void {
  cell.border = {
    top: { style, color: { argb } },
    left: { style, color: { argb } },
    bottom: { style, color: { argb } },
    right: { style, color: { argb } },
  };
}

/**
 * Agrega la hoja "Gantt" al libro. No hace nada si ninguna fila tiene fechas.
 * Devuelve true cuando la hoja se creó.
 */
export function agregarHojaGantt(
  wb: ExcelJS.Workbook,
  filas: FilaGanttExcel[],
  opciones: { titulo?: string; hoyIso?: string } = {}
): boolean {
  const validas = filas
    .map((f) => ({ ...f, ini: partesFecha(f.inicio), fin: partesFecha(f.fin) }))
    .filter((f): f is FilaGanttExcel & { ini: NonNullable<ReturnType<typeof partesFecha>>; fin: NonNullable<ReturnType<typeof partesFecha>> } => Boolean(f.ini && f.fin));

  if (validas.length === 0) return false;

  let minClave = Number.POSITIVE_INFINITY;
  let maxClave = Number.NEGATIVE_INFINITY;
  validas.forEach((f) => {
    const ini = claveMes(f.ini.anio, f.ini.mes);
    const fin = claveMes(f.fin.anio, f.fin.mes);
    minClave = Math.min(minClave, ini, fin);
    maxClave = Math.max(maxClave, ini, fin);
  });

  const meses: { anio: number; mes: number }[] = [];
  for (let clave = minClave; clave <= maxClave; clave++) {
    meses.push({ anio: Math.floor(clave / 12), mes: clave % 12 });
  }

  const hoy = partesFecha(opciones.hoyIso ?? '') ?? partesFecha(new Date().toISOString().slice(0, 10));
  const claveHoy = hoy ? claveMes(hoy.anio, hoy.mes) : -1;

  const COL_BASE = 6; // Código, Nombre, Inicio, Fin, Avance, Estado
  const primeraColMes = COL_BASE + 1;
  const ultimaCol = COL_BASE + meses.length;

  const ws = wb.addWorksheet('Gantt', {
    views: [{ state: 'frozen', xSplit: COL_BASE, ySplit: 3, showGridLines: false }],
    properties: { defaultRowHeight: 20 },
    pageSetup: { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
  });

  // Fila 1: título sobre banda oscura
  const titulo = opciones.titulo?.trim() || 'Gantt del cronograma';
  ws.mergeCells(1, 1, 1, Math.max(ultimaCol, COL_BASE + 1));
  ws.getCell(1, 1).value = titulo;
  for (let col = 1; col <= Math.max(ultimaCol, COL_BASE + 1); col++) {
    const cell = ws.getCell(1, col);
    relleno(cell, COLOR_TITULO);
    cell.border = {};
  }
  const tituloCell = ws.getCell(1, 1);
  tituloCell.font = { size: 15, bold: true, color: { argb: COLOR_BLANCO } };
  tituloCell.alignment = { vertical: 'middle', horizontal: 'left' };
  ws.getRow(1).height = 30;

  // Fila 2: subtítulo y resumen del periodo
  ws.mergeCells(2, 1, 2, Math.max(4, Math.min(COL_BASE, ultimaCol)));
  ws.getCell(2, 1).value = 'Línea de tiempo por elemento · avance y estado reales del cronograma';
  for (let col = 1; col <= Math.max(ultimaCol, COL_BASE + 1); col++) {
    const cell = ws.getCell(2, col);
    relleno(cell, COLOR_BANDA);
    cell.border = {};
  }
  ws.getCell(2, 1).font = { size: 10.5, color: { argb: 'FF334155' } };
  ws.getCell(2, 1).alignment = { vertical: 'middle' };
  if (ultimaCol > COL_BASE) {
    ws.mergeCells(2, COL_BASE + 1, 2, ultimaCol);
    const resumen = ws.getCell(2, COL_BASE + 1);
    resumen.value = `${validas.length} elementos · ${nombreMes(meses[0].anio, meses[0].mes)} a ${nombreMes(meses[meses.length - 1].anio, meses[meses.length - 1].mes)}`;
    resumen.font = { size: 10, italic: true, color: { argb: 'FF475569' } };
    resumen.alignment = { vertical: 'middle', horizontal: 'right' };
  }
  ws.getRow(2).height = 20;

  // Fila 3: encabezados
  const encabezados = ['Código', 'Nombre del elemento', 'Inicio', 'Fin', 'Avance', 'Estado'];
  encabezados.forEach((texto, idx) => {
    const cell = ws.getCell(3, idx + 1);
    cell.value = texto;
    relleno(cell, COLOR_ENCABEZADO);
    caja(cell, COLOR_BLANCO);
    cell.font = { size: 10.5, bold: true, color: { argb: COLOR_BLANCO } };
    cell.alignment = {
      horizontal: idx === 1 ? 'left' : 'center',
      vertical: 'middle',
    };
  });
  meses.forEach((m, idx) => {
    const cell = ws.getCell(3, COL_BASE + idx + 1);
    const esHoy = claveMes(m.anio, m.mes) === claveHoy;
    cell.value = esHoy ? `HOY · ${nombreMes(m.anio, m.mes)}` : nombreMes(m.anio, m.mes);
    relleno(cell, esHoy ? COLOR_ENCABEZADO_HOY : COLOR_ENCABEZADO_MES);
    caja(cell, COLOR_BLANCO);
    cell.font = { size: 9.5, bold: true, color: { argb: COLOR_BLANCO } };
    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
  });
  ws.getRow(3).height = 28;

  // Anchos: columnas de mes de 12, desde la G hasta el último mes del
  // proyecto. Antes eran de 6 y el Gantt quedaba comprimido.
  ws.getColumn(1).width = 11;
  ws.getColumn(2).width = 44;
  ws.getColumn(3).width = 11;
  ws.getColumn(4).width = 11;
  ws.getColumn(5).width = 9;
  ws.getColumn(6).width = 14;
  for (let idx = 0; idx < meses.length; idx++) {
    ws.getColumn(COL_BASE + idx + 1).width = 12;
  }

  // Filas de datos
  validas.forEach((fila, idx) => {
    const r = 4 + idx;
    const row = ws.getRow(r);
    row.height = 22;
    const fondoBase = idx % 2 === 1 ? COLOR_CEBRA : COLOR_BLANCO;
    const nivel = Math.max(0, String(fila.codigo || '').split('.').length - 1);

    // Tabla de datos
    row.getCell(1).value = fila.codigo || '—';
    row.getCell(2).value = fila.nombre || '—';
    row.getCell(3).value = new Date(fila.ini.anio, fila.ini.mes, fila.ini.dia, 12);
    row.getCell(4).value = new Date(fila.fin.anio, fila.fin.mes, fila.fin.dia, 12);
    row.getCell(5).value = Math.max(0, Math.min(100, Number(fila.avance) || 0)) / 100;
    row.getCell(6).value = fila.estado || 'Pendiente';

    for (let col = 1; col <= COL_BASE; col++) {
      const cell = row.getCell(col);
      relleno(cell, fondoBase);
      caja(cell, COLOR_BORDE_SUAVE);
      cell.font = {
        size: 10.5,
        bold: col === 1,
        color: { argb: col === 1 ? 'FF475569' : 'FF1E293B' },
      };
      cell.alignment = {
        horizontal: col === 2 || col === 1 ? 'left' : 'center',
        vertical: 'middle',
        indent: col === 1 ? nivel : 0,
      };
    }
    // Estado como etiqueta de color suave
    const estadoCell = row.getCell(6);
    estadoCell.font = { size: 10, bold: true, color: { argb: colorDeEstado(fila.estado) } };
    row.getCell(3).numFmt = 'dd/mm/yyyy';
    row.getCell(4).numFmt = 'dd/mm/yyyy';
    row.getCell(5).numFmt = '0%';

    // Barra: se pinta cada mes que ocupa el elemento
    const iniClave = claveMes(fila.ini.anio, fila.ini.mes);
    const finClave = claveMes(fila.fin.anio, fila.fin.mes);
    const color = colorDeEstado(fila.estado);
    for (let m = 0; m < meses.length; m++) {
      const clave = claveMes(meses[m].anio, meses[m].mes);
      const cell = row.getCell(COL_BASE + m + 1);
      const esHoy = clave === claveHoy;
      const enBarra = clave >= iniClave && clave <= finClave;
      if (enBarra) {
        relleno(cell, color);
        // Solo un filete blanco arriba y abajo: separa una barra de la otra sin
        // dibujar cuadrícula dentro de la línea de tiempo.
        cell.border = {
          top: { style: 'thin', color: { argb: COLOR_BLANCO } },
          bottom: { style: 'thin', color: { argb: COLOR_BLANCO } },
        };
      } else {
        relleno(cell, esHoy ? COLOR_HOY_SUAVE : fondoBase);
        // Sin bordes: la cuadrícula rompía la lectura de las barras.
        cell.border = {};
      }
    }
  });

  // Leyenda al pie con la referencia de Microsoft Project: una muestra de
  // color pequeña y su etiqueta. Antes eran bloques de color grandes unidos,
  // que se veían como una franja.
  const filaLeyenda = 4 + validas.length + 1;
  ws.getCell(filaLeyenda, 1).value = 'Referencia';
  ws.getCell(filaLeyenda, 1).font = { size: 9.5, bold: true, color: { argb: 'FF475569' } };
  ws.getCell(filaLeyenda, 1).alignment = { horizontal: 'left', vertical: 'middle' };
  ESTADOS_LEYENDA.forEach((estado, idx) => {
    const fila = filaLeyenda + 1 + Math.floor(idx / 3);
    const colMuestra = 1 + (idx % 3) * 2;
    const muestra = ws.getCell(fila, colMuestra);
    muestra.value = '■';
    muestra.font = { size: 13, color: { argb: colorDeEstado(estado) } };
    muestra.alignment = { horizontal: 'right', vertical: 'middle' };
    muestra.border = {};
    const etiqueta = ws.getCell(fila, colMuestra + 1);
    etiqueta.value = estado;
    etiqueta.font = { size: 9.5, color: { argb: 'FF475569' } };
    etiqueta.alignment = { horizontal: 'left', vertical: 'middle' };
    etiqueta.border = {};
  });
  ws.getRow(filaLeyenda).height = 18;
  ws.getRow(filaLeyenda + 1).height = 20;
  ws.getRow(filaLeyenda + 2).height = 20;

  // Separador grueso entre la tabla y la línea de tiempo
  for (let r = 3; r <= 3 + validas.length; r++) {
    const cell = ws.getCell(r, COL_BASE);
    const previo = cell.border || {};
    cell.border = { ...previo, right: { style: 'medium', color: { argb: COLOR_BORDE } } };
  }

  return true;
}
