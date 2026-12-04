import plantillaCronogramaUrl from '../../Bases de Datos/Plantilla_Cronograma_Qaway_Lab.xlsx?url';
import {
  downloadWorkbook,
  fillTemplateSheetRows,
  isoToExcelDate,
  loadWorkbookFromFile,
  loadWorkbookFromUrl,
  parseExcelDateToIso,
  parseExcelPercent,
  readSheetTable,
} from '../../../14-Librerías/2-Excel/excelEngine';
import type { ExcelHeaderSpec } from '../../../14-Librerías/2-Excel/ExcelImportModal';
import type { EdtNodeType } from '../shared/cronograma-core/edtPmbokModel';
import type { Item, Kind, Status } from '../shared/cronograma-core/types';

export const CRONOGRAMA_EXCEL_HEADERS: ExcelHeaderSpec[] = [
  {
    key: 'code',
    label: 'Código',
    required: true,
    description: 'Código jerárquico del elemento. Define la estructura padre-hijo del cronograma.',
    example: '1, 1.1, 1.1.1',
  },
  {
    key: 'name',
    label: 'Nombre',
    required: true,
    description: 'Nombre del componente, producto, paquete de trabajo o hito.',
    example: 'Planificación y levantamiento territorial',
  },
  {
    key: 'tipo',
    label: 'Tipo',
    required: false,
    description: 'Nivel EDT del registro: Componente, Producto, Paquete de Trabajo o Hito.',
    example: 'Componente',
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
    description: 'Estado operativo: Pendiente, En proceso, Completado, Retrasado o En revisión.',
    example: 'En proceso',
  },
  {
    key: 'ambito',
    label: 'Ámbito',
    required: false,
    description: 'Cobertura territorial: Todas las regiones, Nacional, Regional o Local.',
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
  if (norm === 'HITO' || kind === 'hito') return 'Hito';
  return 'Paquete de Trabajo';
}

function mapStatusToExcelLabel(status: Status): string {
  if (status === 'En curso' || status === 'En proceso') return 'En proceso';
  if (status === 'Con retraso') return 'Retrasado';
  if (status === 'Cumple' || status === 'Completado') return 'Completado';
  return 'Pendiente';
}

function mapExcelTypeToInternal(raw: unknown): { edtType: EdtNodeType; kind: Kind } {
  const norm = String(raw ?? '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  if (norm.includes('componente')) return { edtType: 'COMPONENTE', kind: 'subproceso' };
  if (norm.includes('producto')) return { edtType: 'PRODUCTO', kind: 'subproceso' };
  if (norm.includes('hito')) return { edtType: 'HITO', kind: 'hito' };
  return { edtType: 'PAQUETE_TRABAJO', kind: 'subproceso' };
}

function mapExcelStatusToInternal(raw: unknown): Status {
  const norm = String(raw ?? '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  if (norm.includes('complet') || norm.includes('cumple')) return 'Completado';
  if (norm.includes('retras')) return 'Con retraso';
  if (norm.includes('proceso') || norm.includes('curso') || norm.includes('revision')) return 'En proceso';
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
  }

  const cronoWs = wb.getWorksheet('Cronograma');
  if (cronoWs) {
    cronoWs.getCell('A2').value = `Empresa: ${empresaName}`;
    cronoWs.getCell('C2').value = `Proyecto: ${projectName}`;

    if (includeData && items.length > 0) {
      const rows = items.map((item) => {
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

        return [
          item.code || '',
          item.name || '',
          mapNodeTypeToExcelLabel(rawType, item.kind),
          deliverableText,
          isoToExcelDate(item.start),
          isoToExcelDate(item.end),
          null, // Columna G: fórmula automática de duración
          Math.max(0, Math.min(1, (Number(item.progress) || 0) / 100)),
          mapStatusToExcelLabel(item.status),
          item.region || 'Nacional',
          isoToExcelDate(item.actualEnd),
          gestores.join(', '),
          item.description || '',
        ];
      });

      fillTemplateSheetRows(cronoWs, 6, rows, {
        oddTemplateRow: 6,
        evenTemplateRow: 7,
        columnCount: 13,
        formulaColumns: [
          {
            colIndex: 7,
            formulaForRow: (r) => `IF(OR(E${r}="",F${r}=""),"",F${r}-E${r}+1)`,
          },
        ],
      });
    }
  }

  const today = new Date().toISOString().slice(0, 10);
  const safeProject = projectName.replace(/[^a-zA-Z0-9_-]+/g, '_').replace(/^_+|_+$/g, '') || 'Proyecto';
  const filename =
    includeData && items.length > 0
      ? `Cronograma_${safeProject}_${today}.xlsx`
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
    ['codigo', 'nombre', 'tipo', 'inicio', 'fin'],
    5
  );

  const todayIso = new Date().toISOString().slice(0, 10);
  const codeToId = new Map<string, string>();
  const parsedItems: Item[] = [];
  let skippedRows = 0;

  rows.forEach((row, idx) => {
    const v = row.values;
    const rawName = String(v['nombre'] ?? v['nombre de componente o subcomponente'] ?? '').trim();
    if (!rawName) {
      skippedRows++;
      return;
    }

    const rawCode = String(v['codigo'] ?? '').trim() || String(parsedItems.length + 1);
    const { edtType, kind } = mapExcelTypeToInternal(v['tipo']);
    const deliverable = String(v['entregable'] ?? '').trim();
    const startIso = parseExcelDateToIso(v['inicio'] ?? v['fecha inicio']) || todayIso;
    const endIso = parseExcelDateToIso(v['fin'] ?? v['fecha fin']) || startIso;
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
