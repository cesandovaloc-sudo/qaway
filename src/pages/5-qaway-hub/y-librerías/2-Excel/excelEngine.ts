import type ExcelJS from 'exceljs';

type WorkbookConstructor = new () => ExcelJS.Workbook;

async function getWorkbookConstructor(): Promise<WorkbookConstructor> {
  const mod = (await import('exceljs')) as unknown as {
    Workbook?: WorkbookConstructor;
    default?: { Workbook?: WorkbookConstructor } | WorkbookConstructor;
  };
  if (mod.Workbook) return mod.Workbook;
  if (mod.default && typeof mod.default === 'object' && mod.default.Workbook) {
    return mod.default.Workbook;
  }
  throw new Error('No se pudo inicializar el motor ExcelJS en el navegador.');
}

/** Carga una plantilla .xlsx desde una URL/asset preservando estilos, merges, fórmulas y listas. */
export async function loadWorkbookFromUrl(templateUrl: string): Promise<ExcelJS.Workbook> {
  const response = await fetch(templateUrl);
  if (!response.ok) {
    throw new Error(`No se pudo cargar la plantilla Excel (${response.status}).`);
  }
  const buffer = await response.arrayBuffer();
  const Workbook = await getWorkbookConstructor();
  const wb = new Workbook();
  await wb.xlsx.load(buffer);
  return wb;
}

/** Carga un archivo .xlsx/.xlsm subido por el usuario. */
export async function loadWorkbookFromFile(file: File | ArrayBuffer): Promise<ExcelJS.Workbook> {
  const buffer = file instanceof ArrayBuffer ? file : await file.arrayBuffer();
  const Workbook = await getWorkbookConstructor();
  const wb = new Workbook();
  await wb.xlsx.load(buffer);
  return wb;
}

/** Descarga un ExcelJS.Workbook como archivo .xlsx real en el navegador. */
export async function downloadWorkbook(wb: ExcelJS.Workbook, filename: string): Promise<void> {
  const safeName = filename.toLowerCase().endsWith('.xlsx') ? filename : `${filename}.xlsx`;
  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = safeName;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export interface FormulaColumnRule {
  /** Índice 1-based de columna (ej. 7 para columna G). */
  colIndex: number;
  /** Fórmula sin '=' inicial para la fila `rowNumber`. */
  formulaForRow: (rowNumber: number) => string;
}

export interface FillTemplateRowsOptions {
  /** Fila modelo para filas impares relativas (ej. 6). */
  oddTemplateRow?: number;
  /** Fila modelo para filas pares relativas (ej. 7). */
  evenTemplateRow?: number;
  /** Columnas con fórmula automática que se conservan o recalculan por fila. */
  formulaColumns?: FormulaColumnRule[];
  /** Cantidad máxima de columnas a copiar estilo/valor. */
  columnCount: number;
}

/**
 * Escribe filas de datos sobre una hoja plantilla conservando estilos alternados,
 * bordes, formatos numéricos, alturas de fila y fórmulas por fila.
 */
export function fillTemplateSheetRows(
  ws: ExcelJS.Worksheet,
  startRow: number,
  rows: (string | number | Date | null | undefined)[][],
  options: FillTemplateRowsOptions
): void {
  const {
    oddTemplateRow = startRow,
    evenTemplateRow = startRow + 1,
    formulaColumns = [],
    columnCount,
  } = options;

  const oddRowRef = ws.getRow(oddTemplateRow);
  const evenRowRef = ws.getRow(evenTemplateRow);
  const formulaMap = new Map<number, (rowNumber: number) => string>(
    formulaColumns.map((f) => [f.colIndex, f.formulaForRow])
  );

  // Copiar estilos de referencia antes de sobreescribir
  const oddStyles = Array.from({ length: columnCount }, (_, idx) => ({
    style: oddRowRef.getCell(idx + 1).style ? { ...oddRowRef.getCell(idx + 1).style } : undefined,
    numFmt: oddRowRef.getCell(idx + 1).numFmt,
  }));
  const evenStyles = Array.from({ length: columnCount }, (_, idx) => ({
    style: evenRowRef.getCell(idx + 1).style ? { ...evenRowRef.getCell(idx + 1).style } : undefined,
    numFmt: evenRowRef.getCell(idx + 1).numFmt,
  }));
  const defaultHeight = oddRowRef.height || 22.95;

  rows.forEach((rowData, idx) => {
    const rowNum = startRow + idx;
    const targetRow = ws.getRow(rowNum);
    const styles = idx % 2 === 0 ? oddStyles : evenStyles;
    if (!targetRow.height) targetRow.height = defaultHeight;

    for (let col = 1; col <= columnCount; col++) {
      const cell = targetRow.getCell(col);
      const tplStyle = styles[col - 1];
      if (tplStyle?.style) {
        cell.style = { ...tplStyle.style };
      }
      if (tplStyle?.numFmt) {
        cell.numFmt = tplStyle.numFmt;
      }

      const formulaFn = formulaMap.get(col);
      if (formulaFn) {
        cell.value = { formula: formulaFn(rowNum) };
      } else {
        const val = rowData[col - 1];
        cell.value = val === undefined ? null : val;
      }
    }
    targetRow.commit();
  });
}

/**
 * Quita toda fórmula compartida de una hoja: la celda maestra y sus clones.
 * ExcelJS no puede escribir un .xlsx si un clon quedó sin maestra, algo que pasa
 * cuando se sobrescriben o desplazan filas de una plantilla (error
 * "Shared Formula master must exist above and or left of clone for cell ...").
 * Se llama antes de escribir los valores propios; las fórmulas se vuelven a poner
 * celda por celda con `formulaColumns`.
 */
export function clearSharedFormulas(ws: ExcelJS.Worksheet, maxColumn = 30): void {
  ws.eachRow({ includeEmpty: false }, (row) => {
    row.eachCell({ includeEmpty: false }, (cell, colNumber) => {
      if (colNumber > maxColumn) return;
      const value = cell.value as unknown;
      if (!value || typeof value !== 'object') return;
      const obj = value as { shareType?: string; sharedFormula?: unknown };
      if (obj.shareType === 'shared' || obj.sharedFormula !== undefined) {
        cell.value = null;
      }
    });
  });
}

/** Normaliza encabezados de Excel para emparejarlos sin depender de tildes o mayúsculas. */
export function normalizeExcelHeader(header: unknown): string {
  return String(header ?? '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ');
}

function unwrapCellValue(raw: ExcelJS.CellValue): unknown {
  if (raw === null || raw === undefined) return null;
  if (raw instanceof Date) return raw;
  if (typeof raw === 'object') {
    if ('result' in raw) return raw.result ?? null;
    if ('formula' in raw || 'sharedFormula' in raw) return null;
    if ('text' in raw && typeof raw.text === 'string') return raw.text;
    if ('richText' in raw && Array.isArray(raw.richText)) {
      return raw.richText.map((part) => part.text).join('');
    }
    return null;
  }
  return raw;
}

export interface ParsedExcelRow {
  rowNumber: number;
  values: Record<string, unknown>;
}

/**
 * Lee una tabla desde un ExcelJS.Workbook detectando la hoja y la fila de encabezados.
 */
export function readSheetTable(
  wb: ExcelJS.Workbook,
  preferredSheetNames: string[],
  expectedHeaders: string[],
  fallbackHeaderRow = 1
): { sheetName: string; rows: ParsedExcelRow[] } {
  const normalizedPreferred = preferredSheetNames.map((n) => normalizeExcelHeader(n));
  const ws =
    wb.worksheets.find((sheet) => normalizedPreferred.includes(normalizeExcelHeader(sheet.name))) ??
    wb.worksheets.find((sheet) => {
      const n = normalizeExcelHeader(sheet.name);
      return n !== 'portada' && n !== 'listas';
    }) ??
    wb.worksheets[0];

  if (!ws) {
    throw new Error('El archivo Excel no contiene hojas legibles.');
  }

  const normalizedExpected = expectedHeaders.map((h) => normalizeExcelHeader(h));
  let headerRowNum = fallbackHeaderRow;
  let bestMatches = -1;

  const maxScan = Math.min(ws.rowCount || 20, 25);
  for (let r = 1; r <= maxScan; r++) {
    const row = ws.getRow(r);
    let matches = 0;
    row.eachCell((cell) => {
      const text = normalizeExcelHeader(unwrapCellValue(cell.value));
      if (text && normalizedExpected.some((exp) => text === exp || text.startsWith(exp))) {
        matches++;
      }
    });
    if (matches > bestMatches && matches >= 2) {
      bestMatches = matches;
      headerRowNum = r;
    }
  }

  const headerMap = new Map<number, string>();
  ws.getRow(headerRowNum).eachCell((cell, colNumber) => {
    const key = normalizeExcelHeader(unwrapCellValue(cell.value));
    if (key) headerMap.set(colNumber, key);
  });

  const rows: ParsedExcelRow[] = [];
  for (let r = headerRowNum + 1; r <= ws.rowCount; r++) {
    const row = ws.getRow(r);
    const values: Record<string, unknown> = {};
    let hasMeaningfulValue = false;

    headerMap.forEach((key, colNumber) => {
      const val = unwrapCellValue(row.getCell(colNumber).value);
      values[key] = val;
      if (val !== null && val !== undefined && String(val).trim() !== '') {
        // Ignorar columnas calculadas vacías (como Duración cuando Inicio/Fin están vacíos)
        if (!key.startsWith('duracion')) {
          hasMeaningfulValue = true;
        }
      }
    });

    if (hasMeaningfulValue) {
      rows.push({ rowNumber: r, values });
    }
  }

  return { sheetName: ws.name, rows };
}

/** Convierte una fecha YYYY-MM-DD a objeto Date local (mediodía) para escribir en Excel. */
export function isoToExcelDate(iso?: string | null): Date | null {
  if (!iso || typeof iso !== 'string') return null;
  const match = iso.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  if (!Number.isFinite(year) || !Number.isFinite(month) || !Number.isFinite(day)) return null;
  return new Date(year, month, day, 12, 0, 0);
}

/** Convierte una fecha leída de Excel (Date, serial numérico, DD/MM/YYYY o YYYY-MM-DD) a YYYY-MM-DD. */
export function parseExcelDateToIso(val: unknown): string {
  if (val === null || val === undefined || val === '') return '';
  if (val instanceof Date && !Number.isNaN(val.getTime())) {
    const y = val.getUTCFullYear();
    const m = String(val.getUTCMonth() + 1).padStart(2, '0');
    const d = String(val.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  if (typeof val === 'number' && Number.isFinite(val) && val > 1000) {
    // Serial de Excel (base 1899-12-30)
    const utcMs = Math.round((val - 25569) * 86400 * 1000);
    const dt = new Date(utcMs);
    if (!Number.isNaN(dt.getTime())) {
      const y = dt.getUTCFullYear();
      const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
      const d = String(dt.getUTCDate()).padStart(2, '0');
      return `${y}-${m}-${d}`;
    }
  }
  const str = String(val).trim();
  const isoMatch = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;

  const latamMatch = str.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (latamMatch) {
    const dd = latamMatch[1]!.padStart(2, '0');
    const mm = latamMatch[2]!.padStart(2, '0');
    const yyyy = latamMatch[3]!;
    return `${yyyy}-${mm}-${dd}`;
  }
  return '';
}

/** Normaliza porcentaje desde celda Excel (0.45 -> 45, 45 -> 45, "45%" -> 45). */
export function parseExcelPercent(val: unknown): number {
  if (val === null || val === undefined || val === '') return 0;
  if (typeof val === 'number' && Number.isFinite(val)) {
    const pct = val > 0 && val <= 1 ? Math.round(val * 100) : Math.round(val);
    return Math.max(0, Math.min(100, pct));
  }
  const raw = String(val).trim().replace('%', '').replace(',', '.');
  const num = Number(raw);
  if (!Number.isFinite(num)) return 0;
  const pct = raw.includes('.') && num > 0 && num <= 1 ? Math.round(num * 100) : Math.round(num);
  return Math.max(0, Math.min(100, pct));
}
