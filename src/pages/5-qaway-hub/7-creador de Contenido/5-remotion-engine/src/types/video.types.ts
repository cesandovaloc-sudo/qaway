export type SceneComponentType =
  | 'comparacion'
  | 'dashboard'
  | 'kpi_cards'
  | 'embudo'
  | 'proceso'
  | 'conjuntos'
  | 'tabla'
  | 'graficos'
  | 'progreso'
  | 'imagen';

export interface ImageSceneData {
  file: string;
  entrada?: 'desde-arriba' | 'desde-abajo' | 'desde-izquierda' | 'desde-derecha' | 'zoom-suave';
  zoom?: boolean;
  callout?: string;
  caption?: string;
}

export interface KpiMetricItem {
  label: string;
  value: number;
  prefix?: string;
  suffix?: string;
  delta?: string;
}

export interface ComparisonSide {
  heading: string;
  badge: string;
  points: string[];
  accent?: 'steel' | 'medium';
}

export interface FunnelStage {
  label: string;
  value: string;
  percent: number;
}

export interface ProcessStep {
  title: string;
  detail: string;
}

export interface ChartPoint {
  label: string;
  barValue: number;
  lineValue?: number;
}

export interface TableRowData {
  cells: string[];
}

export interface VennSetData {
  leftLabel: string;
  leftItems: string[];
  rightLabel: string;
  rightItems: string[];
  overlapLabel: string;
  overlapItems: string[];
}

export interface ProgressBarItem {
  label: string;
  percent: number;
  valueLabel: string;
}

export interface SceneDataPayload {
  kpis?: KpiMetricItem[];
  comparison?: {
    left: ComparisonSide;
    right: ComparisonSide;
  };
  funnel?: FunnelStage[];
  steps?: ProcessStep[];
  chart?: {
    title: string;
    points: ChartPoint[];
  };
  table?: {
    headers: string[];
    rows: TableRowData[];
  };
  venn?: VennSetData;
  progress?: ProgressBarItem[];
  image?: ImageSceneData;
}

export interface VideoSceneConfig {
  id: string;
  tipo: SceneComponentType;
  kicker?: string;
  titulo: string;
  duracion: number;
  elementos: string[];
  subtitulo: string;
  datos?: SceneDataPayload;
}

export interface VideoProjectConfig {
  slug: string;
  titulo: string;
  formato: '1080x1920';
  fps: number;
  audio?: string;
  sfxTransition?: string;
  avatarFile?: string;
  escenas: VideoSceneConfig[];
}
