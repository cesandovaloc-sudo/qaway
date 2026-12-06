/**
 * cronograma-core — tipos canónicos del cronograma (Fase 2, paso 2)
 *
 * Fuente única de los tipos compartidos por la familia v2
 * (tareas-2, cronograma-gantt, reportes-2, reuniones-2).
 * Este archivo NO renderiza nada y NO depende de React.
 *
 * Superset acordado de las 4 copias locales previas:
 * - WbsNodeType incluye 'PRODUCTO' (nodo intermedio BID/PMBOK, feature EDT).
 * - ColKey incluye 'deliverable' y 'reportType' (variantes de las copias).
 * - Item incluye taskType/icon (única diferencia detectada entre copias).
 */
import type { EdtNodeType } from './edtPmbokModel';
import type { DeliverableFormat } from '../../shared/deliverableTypes';

/** Estado oficial del cronograma (vocabulario MINEDU aprobado). */
export type Status = 'Completado' | 'En curso' | 'En proceso' | 'Pendiente' | 'Con retraso' | 'Cumple';

/** Naturaleza del elemento del cronograma. */
export type Kind = 'hito' | 'subproceso';

/**
 * Nivel oficial de la EDT/WBS.
 * Alias histórico de `EdtNodeType`: existe un único catálogo de tipos de nodo
 * (`edtPmbokModel`), no dos enumeraciones paralelas.
 */
export type WbsNodeType = EdtNodeType;

/** Claves de columnas de la tabla del cronograma (abierto: columnas dinámicas permitidas). */
export type ColKey =
  | 'name'
  | 'code'
  | 'kind'
  | 'deliverable'
  | 'parent'
  | 'start'
  | 'end'
  | 'duration'
  | 'progress'
  | 'status'
  | 'dependencies'
  | 'gestor'
  | 'region'
  | 'distrito'
  | 'sede'
  | 'deviation'
  | 'actualEnd'
  | 'metaInternaEnd'
  | 'reportType'
  | 'actions'
  | (string & {});

export type EditField = ColKey;

/** Entregable oficial vinculado a un item del cronograma. */
export interface DeliverableItem {
  id: string;
  name: string;
  type: DeliverableFormat;
  /** Código estable del catálogo gp_tipos_entregable_c (ej. GEN-001). */
  tipoCodigo?: string | undefined;
  /** Código estable del catálogo gp_estados_entregable_c (pendiente, en_proceso, aprobado, rechazado, completado). */
  estadoCodigo?: string | undefined;
  url?: string | undefined;
  fileName?: string;
}

/** Adjunto del expediente del item. */
export interface AttachmentItem {
  id: string;
  name: string;
  date: string;
  url?: string;
  type?: string;
}

/** Elemento del cronograma maestro (item del Gantt). */
export interface Item {
  id: string;
  code: string;
  name: string;
  kind: Kind;
  /** Clasificación metodológica formal PMI/PMBOK de la EDT/WBS */
  edtType?: EdtNodeType | undefined;
  wbsNodeType?: WbsNodeType | undefined;
  /** Contenedor macro de ciclo de vida temporal (opcional / nullable) */
  faseId?: string | null | undefined;
  parentId?: string | undefined;
  children?: Item[] | undefined;
  start: string;
  end: string;
  progress: number;
  status: Status;
  expanded?: boolean | undefined;
  description?: string | undefined;
  deliverable?: string | undefined;
  deliverables?: DeliverableItem[] | undefined;
  attachments?: AttachmentItem[] | undefined;
  reportType?: string | undefined;
  region?: string | undefined;
  distrito?: string | undefined;
  sede?: string | undefined;
  isSede?: boolean | undefined;
  gestor?: string | undefined;
  gestores?: string[] | undefined;
  tasks?: number | undefined;
  done?: number | undefined;
  unit?: string | undefined;
  phase?: string | null | undefined;
  /** Línea base aprobada (fechas originales contra las que se mide la desviación). */
  baselineStart?: string | undefined;
  baselineEnd?: string | undefined;
  /** Fecha meta interna de seguimiento (editable por administración). */
  metaInternaEnd?: string | undefined;
  /** Fechas reales de ejecución (se registran al iniciar/completar; editables). */
  actualStart?: string | undefined;
  actualEnd?: string | undefined;
  /** Tareas o hitos predecesores en la cadena de prelación / ruta crítica. */
  dependencies?: string[] | undefined;
  /** Tipo de dependencia PMI/PMBOK (FS, SS, FF, SF) proveniente de gp_tipos_dependencia_c. */
  dependencyType?: string | undefined;
  /** Entidad responsable oficial del componente (DRE / UGEL / región). */
  entidadResponsable?: string | undefined;
  /** Estado de Nudo Critico o Solicitud de Prorroga desde sede territorial.
   *  Solo se popula en perspective="territorial"; ignorado en vista central. */
  blockerInfo?: import('../../types').SedeBlockerRequest | undefined;
  /** Tipo de tarea oficial (Reunión, Asistencia técnica, Informe, etc.) e icono Lucide */
  taskType?: string | undefined;
  icon?: string | undefined;
}
