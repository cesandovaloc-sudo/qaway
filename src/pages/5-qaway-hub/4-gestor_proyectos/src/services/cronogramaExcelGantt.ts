import type ExcelJS from 'exceljs';

/**
 * Hoja "Gantt" del Excel del cronograma.
 *
 * Es una hoja aparte: la hoja "Cronograma" queda intacta para poder reimportar
 * el archivo. Aquí solo se dibuja la línea de tiempo con las mismas fechas,
 * avance y estado del panel.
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

const COLOR_ENCABEZADO = 'FF1557C0';
const COLOR_ENCABEZADO_HOY = 'FF0F172A';
const COLOR_BORDE = 'FFE2E8F0';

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
  const ultimaCol = COL_BASE + meses.length;

  const ws = wb.addWorksheet('Gantt', {
    views: [{ state: 'frozen', xSplit: COL_BASE, ySplit: 3, showGridLines: false }],
    properties: { defaultRowHeight: 18 },
  });

  // Fila 1: título
  const titulo = opciones.titulo?.trim() || 'Gantt del cronograma';
  ws.getCell(1, 1).value = titulo;
  ws.mergeCells(1, 1, 1, Math.max(COL_BASE, 10));
  const tituloCell = ws.getCell(1, 1);
  tituloCell.font = { size: 14, bold: true, color: { argb: 'FF0F172A' } };
  tituloCell.alignment = { vertical: 'middle' };
  ws.getRow(1).height = 24;

  // Fila 2: nombre del bloque
  ws.getCell(2, 1).value = 'Línea de tiempo por elemento · avance y estado reales del cronograma';
  ws.mergeCells(2, 1, 2, Math.max(COL_BASE, 10));
  ws.getCell(2, 1).font = { size: 11, color: { argb: 'FF475569' } };

  // Fila 3: encabezados
  const encabezados = ['Código', 'Nombre del elemento', 'Inicio', 'Fin', 'Avance', 'Estado'];
  encabezados.forEach((texto, idx) => {
    ws.getCell(3, idx + 1).value = texto;
  });
  meses.forEach((m, idx) => {
    const cell = ws.getCell(3, COL_BASE + idx + 1);
    const esHoy = claveMes(m.anio, m.mes) === claveHoy;
    cell.value = esHoy ? `HOY · ${nombreMes(m.anio, m.mes)}` : nombreMes(m.anio, m.mes);
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: esHoy ? COLOR_ENCABEZADO_HOY : COLOR_ENCABEZADO },
    };
    cell.font = { size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.alignment = { horizontal: 'center', vertical: 'middle' };
  });
  encabezados.forEach((_, idx) => {
    const cell = ws.getCell(3, idx + 1);
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLOR_ENCABEZADO } };
    cell.font = { size: 10.5, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.alignment = { horizontal: idx >= 2 ? 'center' : 'left', vertical: 'middle' };
  });
  ws.getRow(3).height = 22;

  // Anchos: las columnas de mes quedan angostas y fijas
  ws.getColumn(1).width = 12;
  ws.getColumn(2).width = 42;
  ws.getColumn(3).width = 11;
  ws.getColumn(4).width = 11;
  ws.getColumn(5).width = 9;
  ws.getColumn(6).width = 14;
  for (let idx = 0; idx < meses.length; idx++) {
    ws.getColumn(COL_BASE + idx + 1).width = 5;
  }

  // Filas de datos
  validas.forEach((fila, idx) => {
    const r = 4 + idx;
    const row = ws.getRow(r);
    row.height = 18;

    row.getCell(1).value = fila.codigo || '—';
    row.getCell(2).value = fila.nombre || '—';
    row.getCell(3).value = fila.ini ? new Date(fila.ini.anio, fila.ini.mes, fila.ini.dia, 12) : null;
    row.getCell(4).value = fila.fin ? new Date(fila.fin.anio, fila.fin.mes, fila.fin.dia, 12) : null;
    row.getCell(5).value = Math.max(0, Math.min(100, Number(fila.avance) || 0)) / 100;
    row.getCell(6).value = fila.estado || 'Pendiente';

    for (let col = 1; col <= COL_BASE; col++) {
      const cell = row.getCell(col);
      cell.font = { size: 10.5, color: { argb: col === 1 ? 'FF475569' : 'FF1E293B' }, bold: col === 1 };
      cell.alignment = {
        horizontal: col === 2 ? 'left' : col >= 3 ? 'center' : 'left',
        vertical: 'middle',
        wrapText: false,
      };
      cell.border = { bottom: { style: 'hair', color: { argb: COLOR_BORDE } } };
    }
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
      cell.border = { left: { style: 'hair', color: { argb: COLOR_BORDE } } };
      if (clave < iniClave || clave > finClave) continue;
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: color } };
    }
  });

  return true;
}
