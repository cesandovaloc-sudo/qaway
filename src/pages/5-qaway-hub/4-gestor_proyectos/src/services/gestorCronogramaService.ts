/**
 * QAWAY LAB · Servicio de Persistencia en Supabase para el Gestor de Proyectos
 * Maneja la sincronización bidireccional entre la base de datos Supabase y el estado local.
 */
import { supabase } from './supabaseClient';
import { cargarPerfilGp } from './gpPermisosService';
import { isLegacyCronogramaItem, sortWbsHierarchy } from '../shared/cronograma-core/edtPmbokModel';
import { validateCronogramaItem } from '../validations/cronograma.schema';

/** Re-export del catálogo único de tipos de nodo EDT (no redefinir aquí). */
export type { EdtNodeType, Fase } from '../shared/cronograma-core/edtPmbokModel';
import type { EdtNodeType } from '../shared/cronograma-core/edtPmbokModel';

export interface GanttItemData {
  id: string;
  code: string;
  name: string;
  kind: 'hito' | 'subproceso';
  /** Clasificación metodológica oficial PMI/PMBOK (EDT/WBS) */
  edtType?: EdtNodeType | undefined;
  /** Identificador opcional de la Fase del ciclo de vida (nullable) */
  faseId?: string | null | undefined;
  /** Sub-fase operativa opcional vinculada a la Fase (nullable) */
  subfase?: string | undefined;
  parentId?: string | undefined;
  children?: GanttItemData[] | undefined;
  start: string;
  end: string;
  progress: number;
  status: string;
  expanded?: boolean | undefined;
  description?: string | undefined;
  deliverable?: string | undefined;
  deliverables?: any[] | undefined;
  attachments?: any[] | undefined;
  reportType?: string | undefined;
  region?: string | undefined;
  gestor?: string | undefined;
  gestores?: string[] | undefined;
  tasks?: number | undefined;
  done?: number | undefined;
  unit?: string | undefined;
  phase?: string | null | undefined;
  /** Predecesores de la cadena de prelación (ids de otros ítems del proyecto). */
  dependencies?: string[] | undefined;
  /** Línea base aprobada y fechas reales (Fase 1 de control de plazos). */
  baselineStart?: string | undefined;
  baselineEnd?: string | undefined;
  actualStart?: string | undefined;
  actualEnd?: string | undefined;
  /** 3.ª línea exclusiva de meta interna asignada al equipo (no contamina end ni baselineEnd). */
  metaInternaEnd?: string | undefined;
  /** Entidad responsable declarativa (Sede, Unidad). */
  entidadResponsable?: string | undefined;
  /** Columna de observaciones operativas. */
  observaciones?: string | undefined;
  /** Pautas para el cumplimiento (una viñeta por línea, soporta "Título: descripción"). */
  pautasCumplimiento?: string | undefined;
  /** Valores de columnas dinámicas estilo Notion aisladas por tenant/proyecto. */
  customFields?: Record<string, any> | undefined;
  /** Tipo oficial de tarea (Reunión, Asistencia técnica, Informe, etc.) e icono Lucide */
  taskType?: string;
  icon?: string;
}

// Convertidor de modelo de frontend hacia columnas de base de datos Supabase
const toSupabaseRow = (projectId: string, item: GanttItemData, tenantId?: string | null) => ({
  id: item.id,
  project_id: projectId,
  ...(tenantId ? { tenant_id: tenantId } : {}),
  code: item.code,
  name: item.name,
  kind: item.kind,
  parent_id: item.parentId || null,
  start_date: item.start,
  end_date: item.end,
  progress: item.progress ?? 0,
  status: item.status || 'Pendiente',
  expanded: item.expanded ?? true,
  description: item.description || '',
  deliverable: item.deliverable || '',
  deliverables: item.deliverables || [],
  attachments: item.attachments || [],
  report_type: item.reportType || 'Línea de tiempo',
  region: item.region || 'Todas',
  gestor: item.gestor || 'Sin asignar',
  gestores: item.gestores || [],
  tasks: item.tasks || 0,
  done: item.done || 0,
  baseline_start: item.baselineStart || null,
  baseline_end: item.baselineEnd || null,
  actual_start: item.actualStart || null,
  actual_end: item.actualEnd || null,
  meta_interna_end: item.metaInternaEnd || null,
  entidad_responsable: item.entidadResponsable || null,
  observaciones: item.observaciones || '',
  ...(typeof item.pautasCumplimiento === 'string'
    ? { pautas_cumplimiento: item.pautasCumplimiento }
    : {}),
  custom_fields: item.customFields || {},
  fase_id: item.faseId || null,
  subfase: item.subfase || null,
  task_type: item.taskType || null,
  icon: item.icon || null,
  edt_type: item.edtType || null,
  dependencies: item.dependencies || [],
  updated_at: new Date().toISOString(),
});

// Convertidor de fila de Supabase hacia modelo del frontend
const fromSupabaseRow = (row: any): GanttItemData => ({
  id: row.id,
  code: row.code,
  name: row.name,
  kind: row.kind,
  edtType: (row.edt_type as EdtNodeType | null) || undefined,
  parentId: row.parent_id || undefined,
  start: row.start_date,
  end: row.end_date,
  progress: row.progress ?? 0,
  status: row.status || 'Pendiente',
  expanded: row.expanded ?? true,
  description: row.description || '',
  deliverable: row.deliverable || '',
  deliverables: row.deliverables || [],
  attachments: row.attachments || [],
  reportType: row.report_type || 'Línea de tiempo',
  region: row.region || 'Todas',
  gestor: row.gestor || 'Sin asignar',
  gestores: row.gestores || [],
  tasks: row.tasks || 0,
  done: row.done || 0,
  dependencies: Array.isArray(row.dependencies) ? row.dependencies : undefined,
  baselineStart: row.baseline_start || undefined,
  baselineEnd: row.baseline_end || undefined,
  actualStart: row.actual_start || undefined,
  actualEnd: row.actual_end || undefined,
  metaInternaEnd: row.meta_interna_end || undefined,
  entidadResponsable: row.entidad_responsable || undefined,
  observaciones: typeof row.observaciones === 'string' ? row.observaciones : undefined,
  pautasCumplimiento: typeof row.pautas_cumplimiento === 'string' ? row.pautas_cumplimiento : undefined,
  customFields: row.custom_fields && typeof row.custom_fields === 'object' ? row.custom_fields : undefined,
  faseId: row.fase_id || undefined,
  subfase: row.subfase || undefined,
  taskType: row.task_type || undefined,
  icon: row.icon || undefined,
});

/* Columnas de la Fase 1 (supabase/02_gestor_cronograma_linea_base.sql) y Tipo/Icono. */
const SCHEDULE_COLUMNS = ['baseline_start', 'baseline_end', 'actual_start', 'actual_end', 'meta_interna_end', 'entidad_responsable', 'observaciones', 'pautas_cumplimiento', 'custom_fields', 'fase_id', 'subfase', 'task_type', 'icon', 'edt_type', 'dependencies'] as const;
const SCHEDULE_FIELDS = ['baselineStart', 'baselineEnd', 'actualStart', 'actualEnd', 'metaInternaEnd', 'entidadResponsable', 'observaciones', 'pautasCumplimiento', 'customFields', 'faseId', 'subfase', 'phase', 'taskType', 'icon', 'edtType', 'dependencies'] as const;

/**
 * Estado del esquema del cronograma en esta sesión.
 * Cuando la BD reporta una columna ausente se registra una sola vez y se deja de enviar:
 * así cada guardado posterior vuelve a ser un único round-trip en lugar de fallar y reintentar.
 * La suscripción existe para que la interfaz avise del guardado parcial, en vez de dejarlo solo en consola.
 */
const ETIQUETA_COLUMNA: Record<string, { label: string; script: string }> = {
  baseline_start: { label: 'Línea base (inicio)', script: '02' },
  baseline_end: { label: 'Línea base (fin)', script: '02' },
  actual_start: { label: 'Fecha real (inicio)', script: '02' },
  actual_end: { label: 'Fecha real (fin)', script: '02' },
  task_type: { label: 'Tipo de tarea', script: '04' },
  icon: { label: 'Icono', script: '04' },
  edt_type: { label: 'Tipo EDT', script: '05' },
  dependencies: { label: 'Predecesores', script: '05' },
  pautas_cumplimiento: { label: 'Pautas para el cumplimiento', script: '10' },
};

const columnasAusentes = new Set<string>();
const oyentesEsquema = new Set<(mensaje: string | null) => void>();

function describirAusentes(): string | null {
  if (columnasAusentes.size === 0) return null;
  const items = [...columnasAusentes].map((col) => ETIQUETA_COLUMNA[col] ?? { label: col, script: '' });
  const labels = items.map((i) => i.label);
  const lista =
    labels.length > 1 ? `${labels.slice(0, -1).join(', ')} y ${labels[labels.length - 1]}` : labels[0];
  const frase = labels.length > 1 ? `Guardado parcial: no se guardan ${lista}.` : `Guardado parcial: no se guarda ${lista}.`;
  const scripts = [...new Set(items.map((i) => i.script).filter(Boolean))];
  return scripts.length > 0 ? `${frase} Falta ejecutar el script ${scripts.join(' y ')} en Supabase.` : frase;
}

function registrarColumnasAusentes(columnas: string[]): void {
  let nuevas = false;
  columnas.forEach((col) => {
    if (!columnasAusentes.has(col)) {
      columnasAusentes.add(col);
      nuevas = true;
    }
  });
  if (!nuevas) return;
  console.warn(`[Supabase Cronograma] Esquema incompleto: falta(n) ${columnas.join(', ')}. Se omite solo esa(s) columna(s).`);
  const mensaje = describirAusentes();
  oyentesEsquema.forEach((cb) => cb(mensaje));
}

/**
 * Suscribe la interfaz al estado del esquema. Emite el aviso vigente al suscribirse (una vista
 * montada después de la detección también lo muestra) y en cada nueva columna ausente.
 */
export function suscribirEstadoEsquema(cb: (mensaje: string | null) => void): () => void {
  oyentesEsquema.add(cb);
  if (columnasAusentes.size > 0) cb(describirAusentes());
  return () => {
    oyentesEsquema.delete(cb);
  };
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isUuid = (val?: string | null): val is string => Boolean(val && UUID_RE.test(val));

const gpProjectCache = new Map<string, { id: string; empresaId: string | null }>();

async function resolveGpProject(projectId: string): Promise<{ id: string; empresaId: string | null } | null> {
  if (!supabase || !projectId) return null;
  const cached = gpProjectCache.get(projectId);
  if (cached) return cached;

  let q = supabase.from('gp_proyectos').select('id,empresa_id').eq('is_deleted', false);
  q = isUuid(projectId) ? q.eq('id', projectId) : q.eq('legacy_source_id', projectId);
  const { data } = await q.limit(1).maybeSingle();
  if (!data?.id) return null;
  const resolved = { id: data.id as string, empresaId: (data.empresa_id as string | null) ?? null };
  gpProjectCache.set(projectId, resolved);
  gpProjectCache.set(resolved.id, resolved);
  return resolved;
}

/**
 * Tenant dueño de la fila en `gp_nodos_edt` (empresa_id).
 */
async function resolverTenantId(projectId: string): Promise<string | null> {
  try {
    const perfil = await cargarPerfilGp();
    if (perfil?.tenantId) return perfil.tenantId;
  } catch {
    /* sin sesión legible: se intenta por proyecto */
  }
  const proj = await resolveGpProject(projectId);
  return proj?.empresaId ?? null;
}

const fromGpNodoRow = (r: any): GanttItemData => {
  const m = r.metadata && typeof r.metadata === 'object' ? r.metadata : {};
  return {
    id: r.id,
    code: r.wbs_code || '',
    name: r.nombre || '',
    kind: r.kind === 'hito' ? 'hito' : 'subproceso',
    edtType: (r.edt_type_cached as EdtNodeType | null) || (r.is_entregable ? 'ENTREGABLE' : undefined),
    faseId: r.fase_id || undefined,
    subfase: typeof m.subfase === 'string' ? m.subfase : undefined,
    parentId: r.nodo_padre_id || undefined,
    start: r.fecha_inicio || '',
    end: r.fecha_fin || '',
    progress: Number(r.progreso ?? 0),
    status: r.estado || 'Pendiente',
    expanded: typeof m.expanded === 'boolean' ? m.expanded : true,
    description: r.descripcion || '',
    deliverable: typeof m.deliverable === 'string' ? m.deliverable : '',
    deliverables: Array.isArray(m.deliverables) ? m.deliverables : [],
    attachments: Array.isArray(m.attachments) ? m.attachments : [],
    reportType: typeof m.report_type === 'string' ? m.report_type : 'Línea de tiempo',
    region: r.region || (typeof m.region === 'string' ? m.region : 'Todas'),
    gestor: typeof m.gestor === 'string' ? m.gestor : 'Sin asignar',
    gestores: Array.isArray(m.gestores) ? m.gestores : [],
    tasks: typeof m.tasks === 'number' ? m.tasks : 0,
    done: typeof m.done === 'number' ? m.done : 0,
    dependencies: Array.isArray(m.dependencies) ? m.dependencies : undefined,
    baselineStart: typeof m.baseline_start === 'string' ? m.baseline_start : undefined,
    baselineEnd: typeof m.baseline_end === 'string' ? m.baseline_end : undefined,
    actualStart: r.fecha_inicio_real || undefined,
    actualEnd: r.fecha_fin_real || undefined,
    metaInternaEnd: typeof m.meta_interna_end === 'string' ? m.meta_interna_end : undefined,
    entidadResponsable: typeof m.entidad_responsable === 'string' ? m.entidad_responsable : undefined,
    observaciones: typeof m.observaciones === 'string' ? m.observaciones : undefined,
    pautasCumplimiento: typeof m.pautas_cumplimiento === 'string' ? m.pautas_cumplimiento : undefined,
    customFields: m.custom_fields && typeof m.custom_fields === 'object' ? m.custom_fields : undefined,
    taskType: r.task_type || undefined,
    icon: r.icon || undefined,
  };
};

const toGpNodoRow = (
  gpProjectId: string,
  item: GanttItemData,
  idMap: Map<string, string>,
  empresaId?: string | null,
) => {
  let uuid = isUuid(item.id) ? item.id : idMap.get(item.id);
  if (!uuid) {
    uuid = typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : item.id;
    idMap.set(item.id, uuid);
  }
  const parentUuid = item.parentId
    ? isUuid(item.parentId)
      ? item.parentId
      : idMap.get(item.parentId) || null
    : null;

  return {
    id: uuid,
    proyecto_id: gpProjectId,
    ...(empresaId ? { empresa_id: empresaId } : {}),
    nodo_padre_id: parentUuid,
    fase_id: isUuid(item.faseId) ? item.faseId : null,
    wbs_code: item.code || null,
    nombre: item.name || '',
    descripcion: item.description || null,
    kind: item.kind === 'hito' ? 'hito' : 'subproceso',
    is_entregable: item.edtType === 'ENTREGABLE',
    edt_type_cached: item.edtType || null,
    estado: item.status || 'Pendiente',
    progreso: item.progress ?? 0,
    fecha_inicio: item.start || null,
    fecha_fin: item.end || null,
    fecha_inicio_real: item.actualStart || null,
    fecha_fin_real: item.actualEnd || null,
    region: item.region || null,
    task_type: item.taskType || null,
    icon: item.icon || null,
    legacy_source_id: isUuid(item.id) ? null : item.id,
    is_deleted: false,
    updated_at: new Date().toISOString(),
    metadata: {
      expanded: item.expanded ?? true,
      deliverable: item.deliverable || '',
      deliverables: item.deliverables || [],
      attachments: item.attachments || [],
      report_type: item.reportType || 'Línea de tiempo',
      gestor: item.gestor || 'Sin asignar',
      gestores: item.gestores || [],
      tasks: item.tasks || 0,
      done: item.done || 0,
      dependencies: item.dependencies || [],
      baseline_start: item.baselineStart || null,
      baseline_end: item.baselineEnd || null,
      meta_interna_end: item.metaInternaEnd || null,
      entidad_responsable: item.entidadResponsable || null,
      observaciones: item.observaciones || '',
      ...(typeof item.pautasCumplimiento === 'string' ? { pautas_cumplimiento: item.pautasCumplimiento } : {}),
      custom_fields: item.customFields || {},
      subfase: item.subfase || null,
    },
  };
};

async function buildLegacyToUuidMap(gpProjectId: string): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  if (!supabase) return map;
  const { data } = await supabase
    .from('gp_nodos_edt')
    .select('id,legacy_source_id')
    .eq('proyecto_id', gpProjectId)
    .eq('is_deleted', false);
  for (const r of (data ?? []) as Array<{ id: string; legacy_source_id?: string | null }>) {
    if (r.legacy_source_id) map.set(r.legacy_source_id, r.id);
    map.set(r.id, r.id);
  }
  return map;
}

async function upsertGpNodos(rows: Record<string, any>[]): Promise<{ message: string } | null> {
  const CHUNK_SIZE = 100;
  for (let i = 0; i < rows.length; i += CHUNK_SIZE) {
    const chunk = rows.slice(i, i + CHUNK_SIZE);
    const { error } = await supabase!.from('gp_nodos_edt').upsert(chunk);
    if (error) return { message: error.message };
  }
  return null;
}

const GP_NODOS_SELECT =
  'id,proyecto_id,nodo_padre_id,fase_id,wbs_code,nombre,descripcion,kind,is_entregable,edt_type_cached,estado,progreso,fecha_inicio,fecha_fin,fecha_inicio_real,fecha_fin_real,region,sede_texto,sede_unidad_id,orden,task_type,icon,metadata,legacy_source_id';

/**
 * P1 (gstack 08): dedup de promesas en vuelo por proyecto — evita la doble lectura del gantt
 * causada por el doble montaje (StrictMode) y por consumidores múltiples en carga fría.
 */
const inFlightCronograma = new Map<string, Promise<GanttItemData[] | null>>();

export interface DiagnosticoCargaCronograma {
  projectId: string;
  resolvedId: string | null;
  empresaId: string | null;
  maestroOnly: boolean;
  totalRows: number;
  masterRows: number;
  error: string | null;
}

let ultimoDiagnosticoCronograma: DiagnosticoCargaCronograma | null = null;
export function getUltimoDiagnosticoCronograma(): DiagnosticoCargaCronograma | null {
  return ultimoDiagnosticoCronograma;
}

/**
 * Carga los nodos EDT canónicos desde `public.gp_nodos_edt` resolviendo el UUID en `public.gp_proyectos`
 * (acepta tanto UUID directo como `legacy_source_id`).
 */
export async function fetchGpNodosEdt(
  projectId: string,
  opts?: { maestroOnly?: boolean },
): Promise<GanttItemData[] | null> {
  if (!supabase || !projectId) return null;
  const db = supabase;
  const maestroOnly = Boolean(opts?.maestroOnly);
  const key = maestroOnly ? `gp_nodos:${projectId}:maestro` : `gp_nodos:${projectId}`;
  const existing = inFlightCronograma.get(key);
  if (existing) return existing;

  const run = (async (): Promise<GanttItemData[] | null> => {
    try {
      const proj = await resolveGpProject(projectId);
      if (!proj?.id) {
        ultimoDiagnosticoCronograma = {
          projectId,
          resolvedId: null,
          empresaId: null,
          maestroOnly,
          totalRows: 0,
          masterRows: 0,
          error: 'Proyecto no resuelto en gp_proyectos (RLS o id inexistente)',
        };
        return [];
      }

      const PAGE_SIZE = 1000;
      const allRows: any[] = [];

      if (maestroOnly) {
        // 1 sola petición SQL: excluye *-unit-* en PostgREST (wildcard *) y pt-1.6-* en JS (~322 filas máx -> 1 página)
        for (let from = 0; from < 5000; from += PAGE_SIZE) {
          const { data, error } = await db
            .from('gp_nodos_edt')
            .select(GP_NODOS_SELECT)
            .eq('proyecto_id', proj.id)
            .eq('is_deleted', false)
            .is('sede_unidad_id', null)
            .is('sede_texto', null)
            .or('legacy_source_id.is.null,legacy_source_id.not.ilike.*-unit-*')
            .order('orden', { ascending: true, nullsFirst: false })
            .range(from, from + PAGE_SIZE - 1);

          if (error) {
            console.warn('[Supabase gp_nodos_edt] Error al leer maestros:', error.message);
            ultimoDiagnosticoCronograma = {
              projectId,
              resolvedId: proj.id,
              empresaId: proj.empresaId,
              maestroOnly,
              totalRows: 0,
              masterRows: 0,
              error: `readErr: ${error.message}`,
            };
            return null;
          }
          const page = data ?? [];
          for (const r of page as any[]) {
            const leg = String(r.legacy_source_id || '');
            if (!leg.includes('-unit-') && !leg.startsWith('pt-1.6-')) {
              allRows.push(r);
            }
          }
          if (page.length < PAGE_SIZE) break;
        }
      } else {
        for (let from = 0; from < 15000; from += PAGE_SIZE) {
          const { data, error } = await db
            .from('gp_nodos_edt')
            .select(GP_NODOS_SELECT)
            .eq('proyecto_id', proj.id)
            .eq('is_deleted', false)
            .order('orden', { ascending: true, nullsFirst: false })
            .range(from, from + PAGE_SIZE - 1);

          if (error) {
            console.warn('[Supabase gp_nodos_edt] Error al leer:', error.message);
            ultimoDiagnosticoCronograma = {
              projectId,
              resolvedId: proj.id,
              empresaId: proj.empresaId,
              maestroOnly,
              totalRows: allRows.length,
              masterRows: 0,
              error: `readErr: ${error.message}`,
            };
            return null;
          }
          const page = data ?? [];
          allRows.push(...page);
          if (page.length < PAGE_SIZE) break;
        }
      }

      const rows = allRows;
      ultimoDiagnosticoCronograma = {
        projectId,
        resolvedId: proj.id,
        empresaId: proj.empresaId,
        maestroOnly,
        totalRows: rows.length,
        masterRows: rows.length,
        error: null,
      };

      const mapped = sortWbsHierarchy(rows.map(fromGpNodoRow));
      if (mapped.length > 0) {
        const programarEscritura =
          typeof (globalThis as { requestIdleCallback?: unknown }).requestIdleCallback === 'function'
            ? (cb: () => void) => (globalThis as unknown as { requestIdleCallback: (cb: () => void, o?: { timeout: number }) => void }).requestIdleCallback(cb, { timeout: 2000 })
            : (cb: () => void) => window.setTimeout(cb, 1500);
        programarEscritura(() => {
          try {
            localStorage.setItem(`qaway-gantt-items-${projectId}`, JSON.stringify(mapped));
          } catch {
            /* fallback */
          }
        });
      }
      return mapped;
    } catch (err) {
      console.warn('[Supabase gp_nodos_edt] Excepción al leer:', err);
      ultimoDiagnosticoCronograma = {
        projectId,
        resolvedId: null,
        empresaId: null,
        maestroOnly,
        totalRows: 0,
        masterRows: 0,
        error: `exc: ${err instanceof Error ? err.message : String(err)}`,
      };
      return null;
    }
  })();

  inFlightCronograma.set(key, run);
  try {
    return await run;
  } finally {
    inFlightCronograma.delete(key);
  }
}

/**
 * Carga los ítems del cronograma desde `public.gp_nodos_edt` para el proyecto dado.
 */
export async function fetchCronogramaFromSupabase(
  projectId: string,
  opts?: { maestroOnly?: boolean },
): Promise<GanttItemData[] | null> {
  return fetchGpNodosEdt(projectId, opts);
}

/**
 * Sincroniza un ítem individual (creación o actualización) en Supabase.
 */
export async function upsertCronogramaItemInSupabase(projectId: string, item: GanttItemData): Promise<boolean> {
  if (!supabase) return false;
  const check = validateCronogramaItem({
    id: item.id,
    name: item.name,
    start: item.start || undefined,
    end: item.end || undefined,
    progress: item.progress,
    status: item.status,
  });
  if (!check.ok) {
    console.warn('[Supabase gp_nodos_edt] Payload inválido bloqueado antes de guardar:', item.id, check.errors);
    return false;
  }
  try {
    const proj = await resolveGpProject(projectId);
    if (!proj?.id) return false;
    const empresaId = proj.empresaId || (await resolverTenantId(projectId));
    const idMap = await buildLegacyToUuidMap(proj.id);
    const row = toGpNodoRow(proj.id, item, idMap, empresaId);
    const error = await upsertGpNodos([row]);

    if (error) {
      console.warn('[Supabase gp_nodos_edt] No se pudo sincronizar ítem en BD:', error.message);
      return false;
    }
    return true;
  } catch (err) {
    console.warn('[Supabase gp_nodos_edt] Error al sincronizar ítem:', err);
    return false;
  }
}

let ultimoErrorSincronizacion: string | null = null;

/**
 * Motivo real del último fallo al guardar el cronograma. Sirve para mostrarlo
 * en pantalla en lugar de un aviso genérico.
 */
export function getUltimoErrorSincronizacionCronograma(): string | null {
  return ultimoErrorSincronizacion;
}

/**
 * Sincroniza en lote toda la lista de ítems de un proyecto a `public.gp_nodos_edt`.
 */
export async function syncAllCronogramaItemsToSupabase(projectId: string, items: GanttItemData[]): Promise<boolean> {
  if (!supabase || !items || items.length === 0) return true;
  const invalidos: string[] = [];
  const validItems = items.filter((it) => {
    const check = validateCronogramaItem({
      id: it.id,
      name: it.name,
      start: it.start || undefined,
      end: it.end || undefined,
      progress: it.progress,
      status: it.status,
    });
    if (!check.ok) {
      console.warn('[Supabase gp_nodos_edt] Ítem inválido omitido en lote:', it.id, check.errors);
      invalidos.push(`${it.code || it.name || it.id}: ${check.errors.join(' ')}`);
      return false;
    }
    return true;
  });
  if (validItems.length === 0) {
    ultimoErrorSincronizacion = `Hay elementos con datos inválidos. ${invalidos.slice(0, 3).join(' | ')}`;
    return false;
  }
  try {
    const proj = await resolveGpProject(projectId);
    if (!proj?.id) {
      ultimoErrorSincronizacion =
        'No se encontró el proyecto en la base de datos. Revisa que tu usuario tenga acceso a este proyecto.';
      return false;
    }
    const empresaId = proj.empresaId || (await resolverTenantId(projectId));
    const idMap = await buildLegacyToUuidMap(proj.id);
    // Pre-asignar UUIDs para padres/hijos creados localmente antes de construir filas
    for (const it of validItems) {
      if (!isUuid(it.id) && !idMap.has(it.id)) {
        const u = typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : it.id;
        idMap.set(it.id, u);
      }
    }
    const rows = validItems.map((it) => toGpNodoRow(proj.id, it, idMap, empresaId));
    const error = await upsertGpNodos(rows);

    if (error) {
      console.warn('[Supabase gp_nodos_edt] No se pudo sincronizar lote en BD:', error.message);
      ultimoErrorSincronizacion = `La base de datos rechazó el guardado: ${error.message}`;
      return false;
    }
    const parcial =
      invalidos.length > 0
        ? `${validItems.length} guardados. ${invalidos.length} con datos inválidos: ${invalidos.slice(0, 2).join(' | ')}`
        : null;
    ultimoErrorSincronizacion = parcial;
    return true;
  } catch (err) {
    console.warn('[Supabase gp_nodos_edt] Error al sincronizar lote:', err);
    ultimoErrorSincronizacion = `Error inesperado al guardar: ${err instanceof Error ? err.message : String(err)}`;
    return false;
  }
}

export interface DeleteCronogramaResult {
  ok: boolean;
  deletedIds: string[];
  blockedIds: string[];
  error?: string;
}

/**
 * Marca ítems como eliminados (`is_deleted = true`) en `public.gp_nodos_edt` y verifica contra RLS.
 */
export async function deleteCronogramaItemsVerified(
  projectId: string,
  ids: string[]
): Promise<DeleteCronogramaResult> {
  const allIds = Array.from(new Set(ids.filter(Boolean)));
  if (allIds.length === 0) return { ok: true, deletedIds: [], blockedIds: [] };
  if (!supabase) {
    return { ok: false, deletedIds: [], blockedIds: allIds, error: 'Cliente Supabase no disponible.' };
  }
  try {
    const proj = await resolveGpProject(projectId);
    if (!proj?.id) return { ok: true, deletedIds: [], blockedIds: [] };
    const idMap = await buildLegacyToUuidMap(proj.id);
    const targetUuids = Array.from(new Set(allIds.map((id) => idMap.get(id) || id).filter(isUuid)));
    if (targetUuids.length === 0) return { ok: true, deletedIds: allIds, blockedIds: [] };

    const { data: existingRows, error: checkErr } = await supabase
      .from('gp_nodos_edt')
      .select('id')
      .eq('proyecto_id', proj.id)
      .eq('is_deleted', false)
      .in('id', targetUuids);

    if (checkErr) {
      console.warn('[Supabase gp_nodos_edt] Error verificando ítems antes de eliminar:', checkErr.message);
    }

    const { data: deletedRows, error } = await supabase
      .from('gp_nodos_edt')
      .update({ is_deleted: true, updated_at: new Date().toISOString() })
      .eq('proyecto_id', proj.id)
      .in('id', targetUuids)
      .select('id');

    if (error) {
      console.warn('[Supabase gp_nodos_edt] No se pudo eliminar ítem en BD:', error.message);
      return { ok: false, deletedIds: [], blockedIds: allIds, error: error.message };
    }

    const deletedIds = (deletedRows || []).map((r: { id: string }) => r.id);
    const deletedSet = new Set(deletedIds);
    const existingIds = (existingRows || []).map((r: { id: string }) => r.id);
    const blockedIds = existingIds.filter((id) => !deletedSet.has(id));

    if (blockedIds.length > 0) {
      return {
        ok: false,
        deletedIds,
        blockedIds,
        error: `Supabase bloqueó la eliminación de ${blockedIds.length} registro(s) (permiso cronograma.editar_edt o política RLS). El dato sigue en la base de datos.`,
      };
    }

    return { ok: true, deletedIds, blockedIds: [] };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Error inesperado al eliminar en Supabase.';
    console.warn('[Supabase gp_nodos_edt] Error al eliminar ítem:', err);
    return { ok: false, deletedIds: [], blockedIds: allIds, error: msg };
  }
}

/**
 * Elimina un ítem de Supabase (por id) y opcionalmente todos sus descendientes en cascada.
 */
export async function deleteCronogramaItemFromSupabase(
  projectId: string,
  itemId: string,
  descendantIds: string[] = []
): Promise<boolean> {
  const res = await deleteCronogramaItemsVerified(projectId, [itemId, ...descendantIds]);
  return res.ok;
}

/**
 * [DESHABILITADO - NO USAR HASTA INDICACIÓN DIRECTA DE ADMIN DE PLATAFORMA]
 * Suscripción en tiempo real (Supabase Realtime).
 * Desactivado intencionalmente para evitar costos innecesarios por conexiones WebSocket
 * y multiplicación de mensajes (Fan-Out). Ningún agente debe activarlo sin autorización explícita.
 */
export function calcularSiguienteCodigoEdtLocal(
  items: Array<{ id: string; code: string; kind: string; parentId?: string | undefined }>,
  kind: 'hito' | 'subproceso',
  parentId?: string
): string | null {
  const existingCodes = new Set(items.map((x) => x.code).filter(Boolean));

  if (kind === 'hito') {
    let maxRoot = 0;
    for (const it of items) {
      if (it.parentId) continue;
      const m = /^(\d+)\.?$/.exec((it.code || '').trim());
      if (m?.[1]) {
        const n = parseInt(m[1], 10);
        if (n > maxRoot) maxRoot = n;
      }
    }
    let nextNum = maxRoot + 1;
    while (existingCodes.has(`${nextNum}.`)) nextNum += 1;
    return `${nextNum}.`;
  }

  if (!parentId) return null;
  const parent = items.find((x) => x.id === parentId);
  if (!parent) return null;

  const parentPrefix = (parent.code || '').trim().replace(/\.$/, '') || '1';
  let maxChild = 0;
  for (const it of items) {
    if (it.parentId !== parentId) continue;
    const m = /\.(\d+)$/.exec((it.code || '').trim());
    if (m?.[1]) {
      const n = parseInt(m[1], 10);
      if (n > maxChild) maxChild = n;
    }
  }
  let nextNum = maxChild + 1;
  while (existingCodes.has(`${parentPrefix}.${nextNum}`)) nextNum += 1;
  return `${parentPrefix}.${nextNum}`;
}

export function subscribeCronogramaRealtime(
  _projectId: string,
  _onRemoteChange: () => void
): () => void {
  return () => {};
}
