/**
 * QAWAY LAB · Modelo Oficial de Clasificación EDT / WBS (PMI – PMBOK, BID)
 *
 * FUENTE ÚNICA de la taxonomía de nodos del cronograma. Ningún módulo debe
 * redefinir esta lista, sus etiquetas, sus iconos ni sus reglas: todo se importa de aquí.
 *
 * Tipos de nodo vigentes:
 * - COMPONENTE       Nivel 1 del alcance (raíz con hijos).
 * - PRODUCTO         Agrupador intermedio con hijos (regla BID/PMBOK).
 * - ENTREGABLE       Agrupador de paquetes declarado explícitamente (no derivable del árbol).
 * - PAQUETE_TRABAJO  Hoja terminal, a cualquier profundidad.
 * - HITO             Evento de duración cero; nunca es contenedor.
 *
 * Tipos retirados (solo se aceptan como valor heredado en lectura, ver LEGACY_EDT_TYPES):
 * - FASE          → es una dimensión de agrupación (PROJECT_PHASES_CATALOG), no un nodo de la EDT.
 * - SUBCOMPONENTE → reemplazado por PRODUCTO.
 */

/** Tipos de nodo EDT vigentes (única enumeración válida en todo el producto). */
export const EDT_NODE_TYPES = ['COMPONENTE', 'PRODUCTO', 'ENTREGABLE', 'PAQUETE_TRABAJO', 'HITO'] as const;

export type EdtNodeType = (typeof EDT_NODE_TYPES)[number];

/**
 * Valores retirados que todavía pueden aparecer en registros heredados
 * (localStorage, semillas antiguas o filas creadas con la taxonomía previa).
 */
export const LEGACY_EDT_TYPES = ['FASE', 'SUBCOMPONENTE', 'SUBPROCESO'] as const;

export type LegacyEdtNodeType = (typeof LEGACY_EDT_TYPES)[number];

export interface Fase {
  id: string;
  code: string;
  name: string;
  description?: string;
  order: number;
}

/**
 * Catálogo oficial de Fases del Ciclo de Vida del Proyecto (PMI/PMBOK).
 * Uso opcional (nullable): si un Componente tiene `faseId = null` o el agrupamiento por Fase
 * no está activo, las vistas renderizan directamente desde el Nivel 1 (Componentes).
 */
export const PROJECT_PHASES_CATALOG: Fase[] = [
  { id: 'FASE-INICIO', code: 'F-01', name: 'Inicio', order: 1 },
  { id: 'FASE-PLANIFICACION', code: 'F-02', name: 'Planificación', order: 2 },
  { id: 'FASE-EJECUCION', code: 'F-03', name: 'Ejecución', order: 3 },
  { id: 'FASE-MONITOREO', code: 'F-04', name: 'Monitoreo y Control', order: 4 },
  { id: 'FASE-CIERRE', code: 'F-05', name: 'Cierre', order: 5 },
]

/**
 * Normaliza un valor heredado o desconocido al tipo vigente equivalente.
 * Es la ÚNICA frontera de compatibilidad: el resto del código solo ve EdtNodeType.
 */
export function normalizeEdtType(value?: string | null): EdtNodeType | undefined {
  if (!value) return undefined;
  const raw = String(value).trim().toUpperCase();
  if (raw === 'SUBCOMPONENTE' || raw === 'SUBPROCESO') return 'PRODUCTO';
  if (raw === 'FASE') return 'COMPONENTE';
  return (EDT_NODE_TYPES as readonly string[]).includes(raw) ? (raw as EdtNodeType) : undefined;
}

/** Diccionario oficial de etiquetas visibles para cada tipo de nodo de la EDT. */
export const EDT_NODE_LABELS: Record<EdtNodeType, string> = {
  COMPONENTE: 'Componente',
  PRODUCTO: 'Producto',
  ENTREGABLE: 'Entregable',
  PAQUETE_TRABAJO: 'Paquete de Trabajo',
  HITO: 'Hito',
};

/** Orden jerárquico oficial (1 = nivel más alto). */
export const EDT_NODE_ORDER: Record<EdtNodeType, number> = {
  COMPONENTE: 1,
  PRODUCTO: 2,
  ENTREGABLE: 3,
  PAQUETE_TRABAJO: 4,
  HITO: 4,
};

/** Iconos oficiales por tipo (nombre de icono Lucide; el core no depende de React). */
export const EDT_NODE_ICONS: Record<EdtNodeType, string> = {
  COMPONENTE: 'Layers',
  PRODUCTO: 'Package',
  ENTREGABLE: 'FileCheck',
  PAQUETE_TRABAJO: 'ListChecks',
  HITO: 'Flag',
};

/** Tipos que agrupan otros nodos (nunca son hojas). */
export function isContainerEdtType(type: EdtNodeType): boolean {
  return type === 'COMPONENTE' || type === 'PRODUCTO' || type === 'ENTREGABLE';
}

/** Único valor de tipo que el usuario puede declarar a mano (los demás se derivan). */
export const DECLARABLE_EDT_TYPES: EdtNodeType[] = ['ENTREGABLE'];

/**
 * Determina la clasificación metodológica PMI/PMBOK de un registro del cronograma.
 *
 * REGLA ÚNICA (no duplicar en ninguna vista): *   sin padre (con o sin hijos)                  → COMPONENTE
 *   hoja + duración cero (o declarada HITO)      → HITO
 *   con hijos (declarada ENTREGABLE)             → ENTREGABLE
 *   con hijos                                    → PRODUCTO
 *   hoja                                          → PAQUETE_TRABAJO
 *
 * El tipo se DERIVA del árbol: `edtType` almacenado solo se consulta para HITO y
 * ENTREGABLE, y siempre pasa por `normalizeEdtType` para absorber valores heredados.
 */
export function resolveEdtNodeType(
  item: {
    id: string;
    kind?: 'hito' | 'subproceso';
    edtType?: EdtNodeType | LegacyEdtNodeType | string | undefined;
    parentId?: string | undefined;
    start?: string;
    end?: string;
  },
  allItems: Array<{ id: string; parentId?: string | undefined }> = []
): EdtNodeType {
  const hasChildren = allItems.length > 0 && allItems.some((c) => c.parentId === item.id);
  const declared = normalizeEdtType(item.edtType);

  // Nivel 1 (sin parentId): toda raíz del alcance es un COMPONENTE, incluso sin hijos.
  if (!item.parentId) {
    return 'COMPONENTE';
  }

  // Un Hito nunca es contenedor: con hijos pasa a ser agrupador (PRODUCTO/ENTREGABLE).
  if (!hasChildren && (declared === 'HITO' || (!!item.start && item.start === item.end))) {
    return 'HITO';
  }

  // Nivel intermedio con hijos: ENTREGABLE si fue declarado, si no PRODUCTO (regla BID/PMBOK).
  if (hasChildren) {
    return declared === 'ENTREGABLE' ? 'ENTREGABLE' : 'PRODUCTO';
  }

  // Hoja terminal sin hijos: PAQUETE DE TRABAJO (regla BID/PMBOK).
  return 'PAQUETE_TRABAJO';
}

/**
 * Devuelve la etiqueta visible oficial para la capa de interfaz (UI).
 * Reemplaza el uso erróneo de "Hito" como agrupador por "Componente" (raíz)
 * o "Subcomponente" (nivel hijo agrupador).
 */
export function getEdtNodeDisplayLabel(
  item: {
    id: string;
    kind?: 'hito' | 'subproceso';
    edtType?: EdtNodeType | LegacyEdtNodeType | string | undefined;
    parentId?: string | undefined;
    start?: string;
    end?: string;
  },
  allItems: Array<{ id: string; parentId?: string | undefined }> = []
): string {
  const resolved = resolveEdtNodeType(item, allItems);
  return EDT_NODE_LABELS[resolved] || 'Paquete de Trabajo';
}

/**
 * Estructura tipada de referencia del cronograma regional del proyecto
 * (11 Componentes de Nivel 1, Subcomponentes intermedios, Paquetes de Trabajo y Entregables)
 */
export interface OfficialEdtReferenceRow {
  id: string;
  code: string;
  name: string;
  edtType: EdtNodeType;
  kind: 'hito' | 'subproceso';
  faseId: string | null;
  parentId?: string | undefined;
  subprocesoGroup?: string;
  start: string;
  end: string;
  isContinuousRule?: string;
  entidadResponsable?: string;
  entregableVerificable?: string;
}

/**
 * Catálogo de referencia EDT del proyecto.
 * Se mantiene vacío a propósito: los nodos EDT reales se cargan por proyecto
 * y tenant desde `gp_nodos_edt`; no hay semillas de cliente en el código.
 */
export const CATALOGO_EDT_REFERENCIA: OfficialEdtReferenceRow[] = [];

/**
 * Comparador numérico natural para códigos WBS / EDT (ej. "1.", "1.1", "1.7a", "1.10", "2.", "10.", "11.").
 * Evita el ordenamiento alfabético estándar donde "10." precede erróneamente a "2.".
 */
export function compareWbsCodes(codeA?: string, codeB?: string): number {
  if (!codeA && !codeB) return 0;
  if (!codeA) return 1;
  if (!codeB) return -1;
  const segsA = codeA.replace(/\.$/, '').split('.');
  const segsB = codeB.replace(/\.$/, '').split('.');
  const len = Math.max(segsA.length, segsB.length);
  for (let i = 0; i < len; i++) {
    const sA = segsA[i];
    const sB = segsB[i];
    if (sA === undefined) return -1;
    if (sB === undefined) return 1;
    const matchA = sA.match(/^(\d+)(.*)$/);
    const matchB = sB.match(/^(\d+)(.*)$/);
    if (matchA && matchB) {
      const numA = parseInt(matchA[1] ?? '', 10);
      const numB = parseInt(matchB[1] ?? '', 10);
      if (numA !== numB) return numA - numB;
      const suffComp = (matchA[2] ?? '').localeCompare(matchB[2] ?? '');
      if (suffComp !== 0) return suffComp;
    } else {
      const cmp = sA.localeCompare(sB, undefined, { numeric: true });
      if (cmp !== 0) return cmp;
    }
  }
  return 0;
}

/**
 * Ordena canónicamente una lista jerárquica respetando:
 * 1. Nodos raíz (Componentes principales) ordenados por código WBS ("1.", "2." ... "10.", "11.").
 * 2. Hijos directamente anidados bajo su padre, ordenados por código WBS.
 * 3. Sub-hijos (Nivel 3) anidados bajo su respectivo subcomponente.
 */
export function sortWbsHierarchy<T extends { id: string; code?: string | undefined; parentId?: string | undefined }>(items: T[]): T[] {
  const ids = new Set(items.map((r) => r.id));
  const children = new Map<string, T[]>();
  const roots: T[] = [];
  items.forEach((r) => {
    const pid = r.parentId;
    if (pid && ids.has(pid)) {
      const list = children.get(pid) || [];
      list.push(r);
      children.set(pid, list);
    } else {
      roots.push(r);
    }
  });

  const out: T[] = [];
  const seen = new Set<string>();
  const walk = (list: T[]) => {
    [...list].sort((a, b) => compareWbsCodes(a.code, b.code)).forEach((r) => {
      if (seen.has(r.id)) return;
      seen.add(r.id);
      out.push(r);
      const kids = children.get(r.id);
      if (kids) walk(kids);
    });
  };
  walk(roots);
  return out.length === items.length ? out : items;
}

/**
 * Predicado universal para detectar y aislar registros residuales (mocks de prueba antiguos h1..h9, s11..s99, huérfanos).
 */
export const isLegacyCronogramaItem = (it: { id?: string; name?: string; code?: string }): boolean => {
  if (!it || !it.id) return true;
  if (/^h\d+$/i.test(it.id) || /^s\d+$/i.test(it.id)) return true;
  if (it.id.startsWith('h-') || it.id.startsWith('new-')) return true;
  if (typeof it.name === 'string') {
    const low = it.name.toLowerCase();
    if (low.includes('nuevo hito') || low.includes('nuevo subproceso')) return true;
  }
  return false;
};
