import plantillaCronogramaUrl from '../../Bases de Datos/Plantilla_Cronograma_Qaway_Lab.xlsx?url';
import {
  clearSharedFormulas,
  downloadWorkbook,
  isoToExcelDate,
  loadWorkbookFromFile,
  loadWorkbookFromUrl,
  parseExcelDateToIso,
  parseExcelPercent,
  readSheetTable,
} from '../../../y-librerías/2-Excel/excelEngine';
import { agregarHojaGantt } from './cronogramaExcelGantt';
import type { ExcelHeaderSpec } from '../../../y-librerías/2-Excel/ExcelImportModal';
import type { EdtNodeType } from '../shared/cronograma-core/edtPmbokModel';
import type { Item, Kind, Status } from '../shared/cronograma-core/types';

export const CRONOGRAMA_EXCEL_HEADERS: ExcelHeaderSpec[] = [
  {
    key: 'code',
    label: 'Código',
    required: false,
    description: 'Código jerárquico (1, 1.1, 1.1.1). En la plantilla se calcula automáticamente al elegir el Tipo, o puedes escribirlo manual.',
    example: '1, 1.1, 1.1.1',
  },
  {
    key: 'tipo',
    label: 'Tipo',
    required: false,
    description: 'Nivel EDT oficial: Componente, Producto, Entregable o Paquete de Trabajo.',
    example: 'Componente',
  },
  {
    key: 'name',
    label: 'Nombre del elemento',
    required: true,
    description: 'Nombre del componente, producto, paquete de trabajo o hito.',
    example: 'Planificación y levantamiento de campo',
  },
  {
    key: 'entregable',
    label: 'Entregable',
    required: false,
    description: 'Documento o producto verificable asociado al ítem.',
    example: 'Informe técnico aprobado',
  },
  {
    key: 'inicio',
    label: 'Inicio',
    required: false,
    description: 'Fecha de inicio planificada (DD/MM/YYYY o YYYY-MM-DD).',
    example: '01/09/2026',
  },
  {
    key: 'fin',
    label: 'Fin',
    required: false,
    description: 'Fecha de fin planificada (DD/MM/YYYY o YYYY-MM-DD).',
    example: '30/09/2026',
  },
  {
    key: 'avance',
    label: 'Avance',
    required: false,
    description: 'Porcentaje de progreso físico (0% a 100%).',
    example: '45%',
  },
  {
    key: 'estado',
    label: 'Estado',
    required: false,
    description: 'Semáforo oficial del sistema: Pendiente, En curso, En proceso, Con retraso o Cumple.',
    example: 'En proceso',
  },
  {
    key: 'ambito',
    label: 'Ámbito',
    required: false,
    description: 'Cobertura del proyecto: Todas las regiones, Nacional, Regional o Local.',
    example: 'Nacional',
  },
  {
    key: 'fechaReal',
    label: 'Fecha real',
    required: false,
    description: 'Fecha real de cierre o ejecución cuando corresponda.',
    example: '02/10/2026',
  },
  {
    key: 'responsable',
    label: 'Responsable',
    required: false,
    description: 'Nombre del gestor o responsables separados por coma.',
    example: 'Carlos Sandoval',
  },
  {
    key: 'observaciones',
    label: 'Observaciones',
    required: false,
    description: 'Notas adicionales o alcance del registro.',
    example: 'Validado con equipo regional',
  },
];

/**
 * Nomenclatura única de los archivos del cronograma (Excel y PDF comparten el
 * mismo nombre base: Cronograma_<Proyecto>_<fecha>).
 */
export function nombreBaseArchivoCronograma(
  projectName: string | undefined,
  fechaIso: string = new Date().toISOString().slice(0, 10)
): string {
  const safeProject =
    String(projectName ?? '')
      .replace(/[^a-zA-Z0-9_-]+/g, '_')
      .replace(/^_+|_+$/g, '') || 'Proyecto';
  return `Cronograma_${safeProject}_${fechaIso}`;
}

export function cronogramaItemToPreviewCells(item: Item): Record<string, string | number> {
  return {
    code: item.code,
    name: item.name,
    tipo: mapNodeTypeToExcelLabel(item.edtType || item.wbsNodeType || 'PAQUETE_TRABAJO', item.kind),
    entregable: item.deliverable || '',
    inicio: item.start,
    fin: item.end,
    avance: `${item.progress}%`,
    estado: mapStatusToExcelLabel(item.status),
    ambito: item.region || 'Nacional',
    fechaReal: item.actualEnd || '',
    responsable: item.gestores?.join(', ') || item.gestor || '',
    observaciones: item.description || '',
  };
}

export interface ExportCronogramaExcelOptions {
  items: Item[];
  projectName?: string | undefined;
  empresaName?: string | undefined;
  /** true = exporta datos actuales usando la plantilla; false = descarga plantilla limpia. */
  includeData?: boolean;
  /** Resolver opcional del tipo EDT (COMPONENTE / PRODUCTO / PAQUETE_TRABAJO / HITO). */
  resolveNodeType?: (item: Item) => string;
  /** Resolver opcional de gestores responsables. */
  resolveGestores?: (item: Item) => string[];
}

function mapNodeTypeToExcelLabel(rawType: string, kind: Kind): string {
  const norm = rawType.trim().toUpperCase();
  if (norm === 'COMPONENTE') return 'Componente';
  if (norm === 'PRODUCTO') return 'Producto';
  if (norm === 'ENTREGABLE') return 'Entregable';
  if (norm === 'HITO' || kind === 'hito') return 'Hito';
  return 'Paquete de Trabajo';
}

function mapStatusToExcelLabel(status: Status): string {
  if (status === 'Completado' || status === 'Cumple') return 'Cumple';
  if (status === 'En curso') return 'En curso';
  if (status === 'En proceso') return 'En proceso';
  if (status === 'Con retraso') return 'Con retraso';
  return 'Pendiente';
}

function buildAutoCodeFormula(rowNum: number): string {
  if (rowNum <= 5) {
    return 'IF(AND(B5="",C5=""),"",IF(B5="Componente","1",IF(B5="Producto","1.1",IF(B5="Entregable","1.1.1","1.1.1"))))';
  }
  const prev = rowNum - 1;
  // Último código y tipo no vacíos arriba (B = Tipo, C = Nombre del elemento)
  const lastCode = `IFERROR(LOOKUP(2,1/($A$5:A${prev}<>""),$A$5:A${prev}),"")`;
  const lastType = `IFERROR(LOOKUP(2,1/($A$5:A${prev}<>""),$B$5:B${prev}),"")`;
  const compCount = `MAX(1,COUNTIF($B$5:B${rowNum},"Componente"))`;

  const prodFormula = `${compCount}&"."&IF(OR(${lastCode}="",${lastType}="Componente"),1,IF(ISNUMBER(FIND(".",${lastCode})),VALUE(TRIM(MID(SUBSTITUTE(${lastCode},".",REPT(" ",20)),21,20)))+1,1))`;
  const incLastSeg = `IF(ISERROR(FIND(".",${lastCode})),${lastCode}&".1",LEFT(${lastCode},FIND("@",SUBSTITUTE(${lastCode},".","@",LEN(${lastCode})-LEN(SUBSTITUTE(${lastCode},".","")))))&TEXT(VALUE(TRIM(RIGHT(SUBSTITUTE(${lastCode},".",REPT(" ",20)),20)))+1,"0"))`;
  const entrFormula = `IF(${lastCode}="","1.1.1",IF(OR(${lastType}="Componente",${lastType}="Producto"),${lastCode}&".1",IF(LEN(${lastCode})-LEN(SUBSTITUTE(${lastCode},".",""))>=3,LEFT(${lastCode},FIND("@",SUBSTITUTE(${lastCode},".","@",2)))&TEXT(VALUE(TRIM(MID(SUBSTITUTE(${lastCode},".",REPT(" ",20)),41,20)))+1,"0"),${incLastSeg})))`;
  const leafFormula = `IF(${lastCode}="","1.1.1",IF(OR(${lastType}="Componente",${lastType}="Producto",${lastType}="Entregable"),${lastCode}&".1",${incLastSeg}))`;

  return `IF(AND(B${rowNum}="",C${rowNum}=""),"",IF(B${rowNum}="Componente",TEXT(COUNTIF($B$5:B${rowNum},"Componente"),"0"),IF(B${rowNum}="Producto",${prodFormula},IF(B${rowNum}="Entregable",${entrFormula},${leafFormula}))))`;
}

function mapExcelTypeToInternal(raw: unknown): { edtType: EdtNodeType; kind: Kind } {
  const norm = String(raw ?? '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  if (norm.includes('componente')) return { edtType: 'COMPONENTE', kind: 'subproceso' };
  if (norm.includes('producto')) return { edtType: 'PRODUCTO', kind: 'subproceso' };
  if (norm.includes('entregable')) return { edtType: 'ENTREGABLE', kind: 'subproceso' };
  if (norm.includes('hito')) return { edtType: 'HITO', kind: 'hito' };
  return { edtType: 'PAQUETE_TRABAJO', kind: 'subproceso' };
}

function mapExcelStatusToInternal(raw: unknown): Status {
  const norm = String(raw ?? '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  if (norm.includes('cumple') || norm.includes('complet')) return 'Completado';
  if (norm.includes('retras')) return 'Con retraso';
  if (norm.includes('curso')) return 'En curso';
  if (norm.includes('proceso') || norm.includes('revision')) return 'En proceso';
  return 'Pendiente';
}

/**
 * Exporta el cronograma (o la plantilla vacía) en formato .xlsx real
 * conservando al 100% el diseño de Plantilla_Cronograma_Qaway_Lab.xlsx.
 */
export async function exportCronogramaToExcel({
  items,
  projectName = 'Proyecto',
  empresaName = 'Qaway Lab',
  includeData = true,
  resolveNodeType,
  resolveGestores,
}: ExportCronogramaExcelOptions): Promise<void> {
  const wb = await loadWorkbookFromUrl(plantillaCronogramaUrl);

  const portadaWs = wb.getWorksheet('Portada');
  if (portadaWs) {
    portadaWs.getCell('D10').value = empresaName;
    portadaWs.getCell('D15').value =
      'Ve a la hoja "Cronograma" y registra cada componente, producto o paquete de trabajo en una fila.';
    portadaWs.getCell('D16').value =
      'Elige el Tipo (Componente, Producto, Paquete de Trabajo o Hito): el Código jerárquico (1, 1.1, 1.1.1) se calculará automáticamente.';
    portadaWs.getCell('D17').value =
      'Completa las fechas de inicio y fin; la duración se calculará automáticamente.';
    portadaWs.getCell('D18').value =
      'Actualiza el avance (%) y el estado conforme evolucione el proyecto.';
    portadaWs.getCell('D19').value =
      'Guarda este archivo (.xlsx) y súbelo en "Importar Cronograma" para cargarlo en el sistema.';
  }

  // Alinear la hoja Listas al catálogo EDT/semáforo oficial y ocultarla para mantener el libro limpio
  const listasWs = wb.getWorksheet('Listas');
  if (listasWs) {
    const officialTypes = ['Componente', 'Producto', 'Entregable', 'Paquete de Trabajo'];
    officialTypes.forEach((tp, idx) => {
      listasWs.getCell(`A${2 + idx}`).value = tp;
    });
    listasWs.getCell('A6').value = null;
    const officialStates = ['Pendiente', 'En curso', 'En proceso', 'Con retraso', 'Cumple'];
    officialStates.forEach((st, idx) => {
      const rowNum = 2 + idx;
      listasWs.getCell(`B${rowNum}`).value = st;
      listasWs.getCell(`E${rowNum}`).value = st;
    });
    listasWs.state = 'hidden';
  }

  const cronoWs = wb.getWorksheet('Cronograma');
  if (cronoWs) {
    // 1. Quitar fila 4 ("CRONOGRAMA EDITABLE") para que encabezados queden en fila 4 y datos desde fila 5
    try {
      cronoWs.unMergeCells('A4:M4');
    } catch {
      // Si no estaba combinada, continuar
    }
    cronoWs.spliceRows(4, 1);

    // 1b. La plantilla trae una fórmula compartida en la columna Duración (G).
    // Al mover filas, la celda maestra queda desalineada y ExcelJS no puede
    // escribir el archivo. Se quitan los restos; las fórmulas se ponen por fila.
    clearSharedFormulas(cronoWs, 13);

    // 2. Cabeceras informativas en filas 2 y 3 (tamaño 11 pt)
    cronoWs.getCell('A2').value = `Empresa: ${empresaName}`;
    cronoWs.getCell('C2').value = `Proyecto: ${projectName}`;
    ['A2', 'C2', 'A3'].forEach((addr) => {
      const cell = cronoWs.getCell(addr);
      cell.font = { ...(cell.font || {}), size: 11 };
    });

    // 3. Reordenar encabezados fila 4 y mantener vista sin líneas de cuadrícula + fila 4 inmovilizada
    cronoWs.getColumn(1).width = 12;
    cronoWs.getColumn(2).width = 21;
    cronoWs.getColumn(3).width = 38;
    cronoWs.getCell('A4').value = 'Código';
    cronoWs.getCell('B4').value = 'Tipo';
    cronoWs.getCell('C4').value = 'Nombre del elemento';
    for (let col = 1; col <= 13; col++) {
      const headerCell = cronoWs.getRow(4).getCell(col);
      headerCell.font = { ...(headerCell.font || {}), size: 11, bold: true };
    }
    // Limpiar autoFilter desplazado antes de crear Tabla oficial en A4
    delete (cronoWs as unknown as { autoFilter?: unknown }).autoFilter;
    cronoWs.views = [{ state: 'frozen', ySplit: 4, showGridLines: false }];

    const maxDataRow = Math.max(104, 4 + items.length);

    // 4. Preparar filas para Tabla oficial de Excel (cebras dinámicas sin fill fijo por celda)
    const tableHeaders = [
      'Código',
      'Tipo',
      'Nombre del elemento',
      'Entregable',
      'Inicio',
      'Fin',
      'Duración (días)',
      'Avance',
      'Estado',
      'Ámbito',
      'Fecha real',
      'Responsable',
      'Observaciones',
    ];

    const dataRows: unknown[][] = [];
    if (includeData && items.length > 0) {
      items.forEach((item, idx) => {
        const r = 5 + idx;
        const rawType = resolveNodeType
          ? resolveNodeType(item)
          : item.edtType || item.wbsNodeType || (item.parentId ? 'PAQUETE_TRABAJO' : 'COMPONENTE');
        const gestores = resolveGestores
          ? resolveGestores(item)
          : item.gestores && item.gestores.length > 0
            ? item.gestores
            : item.gestor
              ? [item.gestor]
              : [];
        const deliverableText =
          item.deliverable ||
          (item.deliverables && item.deliverables.length > 0
            ? item.deliverables.map((d) => d.name).filter(Boolean).join(', ')
            : '');

        dataRows.push([
          item.code || '',
          mapNodeTypeToExcelLabel(rawType, item.kind),
          item.name || '',
          deliverableText,
          isoToExcelDate(item.start),
          isoToExcelDate(item.end),
          { formula: `IF(OR(E${r}="",F${r}=""),"",F${r}-E${r}+1)` },
          Math.max(0, Math.min(1, (Number(item.progress) || 0) / 100)),
          mapStatusToExcelLabel(item.status),
          item.region || 'Nacional',
          isoToExcelDate(item.actualEnd),
          gestores.join(', '),
          item.description || '',
        ]);
      });
    }

    // Rellenar hasta maxDataRow en los dos casos: las filas libres conservan el
    // código automático y la duración, igual que la plantilla original.
    for (let r = 5 + dataRows.length; r <= maxDataRow; r++) {
      dataRows.push([
        { formula: buildAutoCodeFormula(r) },
        null,
        null,
        null,
        null,
        null,
        { formula: `IF(OR(E${r}="",F${r}=""),"",F${r}-E${r}+1)` },
        null,
        null,
        null,
        null,
        null,
        null,
      ]);
    }

    // Quitar fill fijo de celdas de datos para que manden las cebras nativas de la Tabla Excel
    for (let r = 5; r <= maxDataRow; r++) {
      const row = cronoWs.getRow(r);
      for (let col = 1; col <= 13; col++) {
        const c = row.getCell(col);
        c.fill = { type: 'pattern', pattern: 'none' };
        c.font = { ...(c.font || {}), size: 11 };
        if (col === 5 || col === 6 || col === 11) c.numFmt = 'dd/mm/yyyy';
        if (col === 7) c.numFmt = '0';
        if (col === 8) c.numFmt = '0%';
      }
    }

    cronoWs.addTable({
      name: 'TablaCronograma',
      ref: 'A4',
      headerRow: true,
      totalsRow: false,
      style: {
        theme: 'TableStyleMedium2',
        showRowStripes: true,
      },
      columns: tableHeaders.map((name) => ({ name, filterButton: true })),
      rows: dataRows,
    });

    // Encabezados fila 4: gris pizarra (#334155) para columnas automáticas/no editables (A=Código, G=Duración) y azul (#1557C0) para editables
    for (let col = 1; col <= 13; col++) {
      const isReadOnlyAutoCol = col === 1 || col === 7;
      const headerCell = cronoWs.getRow(4).getCell(col);
      headerCell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: isReadOnlyAutoCol ? 'FF334155' : 'FF1557C0' },
      };
      headerCell.font = {
        ...(headerCell.font || {}),
        size: 11,
        bold: true,
        color: { argb: 'FFFFFFFF' },
      };
    }

    // Marcar sutilmente con texto pizarra las columnas automáticas (A y G) sin romper la cebra de Tabla
    for (let r = 5; r <= maxDataRow; r++) {
      const row = cronoWs.getRow(r);
      [1, 7].forEach((col) => {
        const c = row.getCell(col);
        c.font = { ...(c.font || {}), size: 11, color: { argb: 'FF475569' } };
      });
    }

    // Garantizar desplegables nativos de Excel (B = Tipo, I = Estado, J = Ámbito)
    const dv = (cronoWs as unknown as {
      dataValidations?: {
        add: (range: string, rule: Record<string, unknown>) => void;
      };
    }).dataValidations;
    if (dv?.add) {
      dv.add(`B5:B${maxDataRow}`, {
        type: 'list',
        allowBlank: true,
        formulae: ['"Componente,Producto,Entregable,Paquete de Trabajo"'],
      });
      dv.add(`I5:I${maxDataRow}`, {
        type: 'list',
        allowBlank: true,
        formulae: ['"Pendiente,En curso,En proceso,Con retraso,Cumple"'],
      });
      dv.add(`J5:J${maxDataRow}`, {
        type: 'list',
        allowBlank: true,
        formulae: ['"Todas las regiones,Nacional,Regional,Local"'],
      });
    }

  }

  // Hoja aparte con la línea de tiempo. La hoja Cronograma no se toca: sigue
  // siendo la que se usa para reimportar el archivo.
  let ganttCreada = false;
  if (includeData && items.length > 0) {
    ganttCreada = agregarHojaGantt(
      wb,
      items.map((item) => ({
        codigo: item.code || '',
        nombre: item.name || '',
        inicio: item.start || '',
        fin: item.end || '',
        avance: Number(item.progress) || 0,
        estado: mapStatusToExcelLabel(item.status),
      })),
      { titulo: `Gantt · ${projectName}` }
    );
  }

  // Abrir el archivo en la hoja "Gantt" cuando existe (es la vista de lectura);
  // sin datos, abrir en "Cronograma", que es la hoja editable.
  const indiceGantt = wb.worksheets.findIndex((s) => s.name === 'Gantt');
  const indiceCrono = wb.worksheets.findIndex((s) => s.name === 'Cronograma');
  const activeTab = ganttCreada && indiceGantt >= 0 ? indiceGantt : indiceCrono >= 0 ? indiceCrono : 0;
  if (ganttCreada && indiceGantt >= 0) {
    wb.getWorksheet('Gantt')!.state = 'visible';
  }
  wb.views = [
    {
      x: 0,
      y: 0,
      width: 10000,
      height: 20000,
      firstSheet: 0,
      activeTab,
      visibility: 'visible',
    },
  ];

  const today = new Date().toISOString().slice(0, 10);
  const filename =
    includeData && items.length > 0
      ? `${nombreBaseArchivoCronograma(projectName, today)}.xlsx`
      : `Plantilla_Cronograma_Qaway_Lab_${today}.xlsx`;

  await downloadWorkbook(wb, filename);
}

export interface ImportedCronogramaResult {
  items: Item[];
  sheetName: string;
  skippedRows: number;
}

/**
 * Importa ítems de cronograma desde un archivo .xlsx siguiendo la estructura
 * de Plantilla_Cronograma_Qaway_Lab.xlsx y reconstruye la jerarquía por Código (1, 1.1, 1.1.1).
 */
export async function importCronogramaFromExcel(file: File): Promise<ImportedCronogramaResult> {
  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  if (ext !== 'xlsx' && ext !== 'xlsm') {
    throw new Error('Selecciona un archivo Excel válido (.xlsx) basado en la plantilla oficial.');
  }

  const wb = await loadWorkbookFromFile(file);
  const { sheetName, rows } = readSheetTable(
    wb,
    ['Cronograma'],
    ['codigo', 'tipo', 'nombre del elemento', 'nombre', 'inicio', 'fin'],
    4
  );

  const todayIso = new Date().toISOString().slice(0, 10);
  const codeToId = new Map<string, string>();
  const parsedItems: Item[] = [];
  let skippedRows = 0;

  let compIdx = 0;
  let prodIdx = 0;
  let leafIdx = 0;

  rows.forEach((row, idx) => {
    const v = row.values;
    const rawName = String(
      v['nombre del elemento'] ?? v['nombre'] ?? v['nombre de componente o subcomponente'] ?? ''
    ).trim();
    if (!rawName) {
      skippedRows++;
      return;
    }

    const { edtType, kind } = mapExcelTypeToInternal(v['tipo']);
    let rawCode = String(v['codigo'] ?? '').trim();
    if (!rawCode) {
      if (edtType === 'COMPONENTE') {
        compIdx += 1;
        prodIdx = 0;
        leafIdx = 0;
        rawCode = String(compIdx);
      } else if (edtType === 'PRODUCTO') {
        if (compIdx === 0) compIdx = 1;
        prodIdx += 1;
        leafIdx = 0;
        rawCode = `${compIdx}.${prodIdx}`;
      } else {
        if (compIdx === 0) compIdx = 1;
        if (prodIdx === 0) prodIdx = 1;
        leafIdx += 1;
        rawCode = `${compIdx}.${prodIdx}.${leafIdx}`;
      }
    }
    const deliverable = String(v['entregable'] ?? '').trim();
    const startIso = parseExcelDateToIso(v['inicio'] ?? v['fecha inicio']) || todayIso;
    const endIso =
      edtType === 'HITO'
        ? startIso
        : parseExcelDateToIso(v['fin'] ?? v['fecha fin']) || startIso;
    const progress = parseExcelPercent(v['avance'] ?? v['avance (%)']);
    const status = mapExcelStatusToInternal(v['estado']);
    const region = String(v['ambito'] ?? v['region'] ?? '').trim() || 'Nacional';
    const actualEnd = parseExcelDateToIso(v['fecha real']);
    const rawResp = String(v['responsable'] ?? v['responsable(s)'] ?? '').trim();
    const gestores = rawResp
      ? rawResp
          .split(/[,;]+/)
          .map((s) => s.trim())
          .filter(Boolean)
      : [];
    const description = String(v['observaciones'] ?? v['descripcion'] ?? '').trim();

    const id = `imp-${Date.now()}-${idx + 1}`;
    codeToId.set(rawCode, id);

    const item: Item = {
      id,
      code: rawCode,
      name: rawName,
      kind,
      edtType,
      wbsNodeType: edtType,
      start: startIso,
      end: endIso < startIso ? startIso : endIso,
      progress,
      status,
      expanded: true,
      region,
      ...(deliverable ? { deliverable } : {}),
      ...(actualEnd ? { actualEnd } : {}),
      ...(gestores.length > 0 ? { gestores, gestor: gestores[0] } : {}),
      ...(description ? { description } : {}),
    };

    parsedItems.push(item);
  });

  // Reconstruir jerarquía parentId por código (ej. 1.1.1 -> 1.1 -> 1)
  parsedItems.forEach((item) => {
    const parts = item.code.split('.');
    if (parts.length > 1) {
      parts.pop();
      const parentCode = parts.join('.');
      const parentId = codeToId.get(parentCode);
      if (parentId && parentId !== item.id) {
        item.parentId = parentId;
      }
    }
  });

  return { items: parsedItems, sheetName, skippedRows };
}
