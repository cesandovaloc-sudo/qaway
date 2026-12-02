import { supabase } from './supabaseClient';
import { exigirContextoEscritura, exigirContextoLectura, ErrorSesion } from './contextoSesion';

export type GestorUnitType =
  | 'central'
  | 'dre'
  | 'ugel'
  | 'obra'
  | 'jefatura'
  | 'tienda'
  | 'oficina'
  | 'departamento'
  | 'other';

export interface GestorUnit {
  id: string;
  tenantId: string | null;
  parentUnitId: string | null;
  name: string;
  code: string | null;
  unitType: GestorUnitType;
  region: string | null;
  macroregion: string | null;
  address: string | null;
  status: 'active' | 'inactive' | 'archived';
  metadata: Record<string, unknown>;
  progress?: number;
  complianceStatus?: string;
  gestor?: string;
  startDate?: string;
  endDate?: string;
}

export interface GestorUnitMember {
  id: string;
  tenantId: string | null;
  unitId: string;
  userId: string | null;
  responsibility: string | null;
  isPrimary: boolean;
  status: 'active' | 'inactive';
}

export interface GestorProjectUnit {
  projectId: string;
  unitId: string;
  responsibility: string | null;
}

const mapUnit = (row: any): GestorUnit => ({
  id: row.id,
  tenantId: row.tenant_id ?? null,
  parentUnitId: row.parent_unit_id ?? null,
  name: row.name,
  code: row.code ?? null,
  unitType: row.unit_type ?? 'other',
  region: row.region ?? null,
  macroregion: row.macroregion ?? null,
  address: row.address ?? null,
  status: row.status ?? 'active',
  metadata: row.metadata ?? {},
  progress: typeof row.metadata?.progress === 'number' ? row.metadata.progress : undefined,
  complianceStatus: row.metadata?.compliance_status,
  gestor: row.metadata?.gestor,
  startDate: row.metadata?.start_date,
  endDate: row.metadata?.end_date,
});

const mapGpSedeToUnit = (row: any): GestorUnit => {
  const meta = row.metadata ?? {};
  const estado = row.estado ?? (row.activo === false ? 'inactivo' : 'activo');
  const status: GestorUnit['status'] =
    estado === 'archived' || estado === 'archivado' ? 'archived' :
    (row.activo === false || estado === 'inactive' || estado === 'inactivo') ? 'inactive' : 'active';
  const unitType = (meta.origen_unit_type || row.tipo_codigo || 'other') as GestorUnitType;
  return {
    id: row.id,
    tenantId: row.empresa_id ?? null,
    parentUnitId: null,
    name: row.nombre,
    code: row.codigo ?? null,
    unitType,
    region: row.departamento ?? row.region ?? null,
    macroregion: null,
    address: row.direccion ?? null,
    status,
    metadata: meta,
    progress: typeof meta.progress === 'number' ? meta.progress : undefined,
    complianceStatus: meta.compliance_status,
    gestor: meta.gestor,
    startDate: meta.start_date,
    endDate: meta.end_date,
  };
};

const mapMember = (row: any): GestorUnitMember => ({
  id: row.id,
  tenantId: row.empresa_id ?? row.tenant_id ?? null,
  unitId: row.sede_id ?? row.unit_id,
  userId: row.user_id ?? null,
  responsibility: row.responsibility ?? null,
  isPrimary: Boolean(row.is_primary),
  status: row.status ?? 'active',
});

/**
 * Etapa 4: la identidad ya NO se recibe por parámetro. El parámetro `tenantId`
 * es solo un FILTRO opcional validado contra la sesión real del Hub:
 *  · Plataforma (public.users.is_platform_admin): todas las unidades, o las del
 *    tenant pedido si se filtra.
 *  · Empresa autorizada (user_can_use_app 'gestor-proyectos'): SUS unidades +
 *    el catálogo nacional (251 semillas con tenant_id NULL, solo lectura).
 *    Nunca unidades privadas de otra empresa.
 *  · Sin sesión / sin acceso a la app / filtro ajeno: ErrorSesion (fail-closed).
 */
/**
 * P1 (gstack 08): dedup de peticiones en vuelo por recurso (misma firma ⇒ misma promesa compartida).
 */
const inFlightUnits = new Map<string, Promise<GestorUnit[]>>();
const inFlightUnitMembers = new Map<string, Promise<GestorUnitMember[]>>();
const inFlightProjectUnits = new Map<string, Promise<GestorProjectUnit[]>>();

export async function listGestorUnits(tenantId?: string | null): Promise<GestorUnit[]> {
  if (!supabase) return []; // modo local explícito: no hay datos que filtrar (fail-closed)
  const db = supabase;
  const ctx = await exigirContextoLectura();
  const pedido = typeof tenantId === 'string' && tenantId.trim() !== '' ? tenantId.trim() : null;
  if (!ctx.esPlataforma) {
    if (pedido !== null && pedido !== ctx.tenantId) {
      throw new ErrorSesion(
        'TENANT_AJENO',
        `El tenantId solicitado ("${pedido}") no es la empresa autenticada ("${ctx.tenantId ?? 'sin tenant'}"): ` +
        'la identidad real no puede sustituirse por parámetro.',
      );
    }
  }
  const key = `tenant:${tenantId ?? 'all'}`;
  const existing = inFlightUnits.get(key);
  if (existing) return existing;
  const run = (async (): Promise<GestorUnit[]> => {
    const gpTenantId = !ctx.esPlataforma ? ctx.tenantId : pedido;
    if (!ctx.esPlataforma && gpTenantId === null) {
      throw new ErrorSesion('SIN_ACCESO_APP', 'La cuenta autenticada no tiene empresa asignada.');
    }
    let gpQuery = db
      .from('gp_sedes')
      .select('id,empresa_id,tipo_codigo,codigo,nombre,departamento,direccion,activo,estado,is_deleted,metadata')
      .eq('is_deleted', false)
      .order('nombre');
    if (gpTenantId) {
      gpQuery = gpQuery.eq('empresa_id', gpTenantId);
    }
    const { data: gpData, error: gpError } = await gpQuery;
    if (gpError) throw gpError;
    return (gpData ?? []).map(mapGpSedeToUnit);
  })();
  inFlightUnits.set(key, run);
  try {
    return await run;
  } finally {
    inFlightUnits.delete(key);
  }
}

export async function listGestorUnitMembers(unitId: string): Promise<GestorUnitMember[]> {
  if (!supabase) return [];
  const db = supabase;
  const key = `unit:${unitId}`;
  const existing = inFlightUnitMembers.get(key);
  if (existing) return existing;
  const run = (async (): Promise<GestorUnitMember[]> => {
    // P2 (gstack 08): columnas explícitas (superset de los campos que mapea mapMember + created_at del orden)
    // Tolerante al esquema: si alguna columna aún no existe en la BD, relee con select=*.
    let respuesta = await db
      .from('gp_sede_miembros')
      .select('id,empresa_id,sede_id,user_id,responsibility,is_primary,status,created_at')
      .eq('sede_id', unitId)
      .order('created_at');
    if (respuesta.error) {
      respuesta = await db
        .from('gp_sede_miembros')
        .select('*')
        .eq('sede_id', unitId)
        .order('created_at');
    }
    if (respuesta.error) throw respuesta.error;
    return (respuesta.data ?? []).map(mapMember);
  })();
  inFlightUnitMembers.set(key, run);
  try {
    return await run;
  } finally {
    inFlightUnitMembers.delete(key);
  }
}

export async function listGestorProjectUnits(projectId: string): Promise<GestorProjectUnit[]> {
  if (!supabase) return [];
  const db = supabase;
  const key = `project:${projectId}`;
  const existing = inFlightProjectUnits.get(key);
  if (existing) return existing;
  const run = (async (): Promise<GestorProjectUnit[]> => {
    const { data, error } = await db
      .from('gestor_proyecto_unidades')
      .select('project_id, unit_id, responsibility')
      .eq('project_id', projectId);
    if (error) throw error;
    return (data ?? []).map((row: any) => ({
      projectId: row.project_id,
      unitId: row.unit_id,
      responsibility: row.responsibility ?? null,
    }));
  })();
  inFlightProjectUnits.set(key, run);
  try {
    return await run;
  } finally {
    inFlightProjectUnits.delete(key);
  }
}

/** Id NUEVO con randomUUID (colisión ⇒ error explícito; jamás reutiliza ids). */
function generarIdUnidad(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return `unit-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e12).toString(36)}`;
}

/**
 * Etapa 4 — creación con la sesión real del Hub:
 *  · INSERT puro (NUNCA upsert): jamás sobrescribe una unidad existente
 *    (p. ej. una de las 251 semillas); colisión de id/code ⇒ error explícito.
 *  · Empresa: tenant_id = empresa AUTENTICADA (obligatorio). El tenantId del
 *    parámetro, si viene, solo se acepta si COINCIDE — nunca lo sustituye.
 *  · Plataforma: puede fijar tenant explícito (o NULL ⇒ catálogo nacional).
 *  · Sin cliente / sin sesión / sin acceso / rol insuficiente: ErrorSesion.
 *  · Fallo de BD: se PROPAGA. Sin fallback local silencioso: la operación debía
 *    persistir; fingir éxito dejaría datos huérfanos en la UI.
 */
export async function createGestorUnit(unit: Partial<GestorUnit>): Promise<GestorUnit> {
  if (!supabase) {
    throw new ErrorSesion(
      'CLIENTE_INDISPONIBLE',
      'No hay cliente Supabase disponible: la unidad no puede persistirse.',
    );
  }
  const tenantParam = typeof unit.tenantId === 'string' && unit.tenantId.trim() !== '' ? unit.tenantId.trim() : null;
  const ctx = await exigirContextoEscritura(tenantParam);
  const tenantIdFinal = ctx.esPlataforma ? tenantParam : ctx.tenantId;
  if (!ctx.esPlataforma && tenantIdFinal === null) {
    throw new ErrorSesion(
      'SIN_ACCESO_APP',
      'La empresa autenticada no tiene tenant asignado: no se puede crear la unidad.',
    );
  }

  const newId = typeof unit.id === 'string' && unit.id.trim() !== '' ? unit.id.trim() : generarIdUnidad();
  const cleanCode = (unit.code || unit.name?.replace(/\s+/g, '-').toUpperCase() || `UNIT-${Date.now()}`).trim();

  const tipoSede = unit.unitType === 'central'
    ? 'oficina'
    : (unit.unitType === 'dre' || unit.unitType === 'ugel' || unit.unitType === 'obra' ? 'sede_operativa' : 'otra');

  const row = {
    id: newId,
    empresa_id: tenantIdFinal,
    sede_padre_id: unit.parentUnitId ?? null,
    nombre: unit.name?.trim() || 'Nueva Sede',
    codigo: cleanCode,
    tipo_codigo: tipoSede,
    departamento: unit.region ?? null,
    direccion: unit.address ?? null,
    es_principal: false,
    activo: (unit.status || 'active') === 'active',
    estado: (unit.status || 'active') === 'active' ? 'activo' : 'inactivo',
    is_deleted: false,
    metadata: {
      ...(unit.metadata || {}),
      origen_unit_type: unit.unitType || 'ugel',
      ...(unit.gestor ? { gestor: unit.gestor } : {}),
      ...(typeof unit.progress === 'number' ? { progress: unit.progress } : {}),
      ...(unit.complianceStatus ? { compliance_status: unit.complianceStatus } : {}),
    },
    updated_at: new Date().toISOString(),
  };

  const { data, error } = await supabase
    .from('gp_sedes')
    .insert(row)
    .select('id,empresa_id,sede_padre_id,nombre,codigo,tipo_codigo,departamento,direccion,activo,estado,metadata')
    .single();
  if (error) {
    throw new Error(`No se pudo crear la unidad: ${error.message}`);
  }
  if (!data) {
    throw new Error('No se pudo crear la unidad: la base de datos no devolvió la fila insertada.');
  }

  inFlightUnits.clear();
  return mapGpSedeToUnit(data);
}

/** Persiste avance y estado de cumplimiento en `gp_sedes.metadata` para una sede. */
export async function updateGpSedeProgress(
  sedeId: string,
  progress: number,
  complianceStatus?: string,
): Promise<boolean> {
  if (!supabase || !sedeId) return false;
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(sedeId);
  if (!isUuid) return false;
  try {
    const { data: existing } = await supabase
      .from('gp_sedes')
      .select('metadata')
      .eq('id', sedeId)
      .maybeSingle();
    const prevMeta = (existing?.metadata && typeof existing.metadata === 'object' ? existing.metadata : {}) as Record<string, unknown>;
    const nextMeta = {
      ...prevMeta,
      progress,
      ...(complianceStatus ? { compliance_status: complianceStatus } : {}),
    };
    const { error } = await supabase
      .from('gp_sedes')
      .update({ metadata: nextMeta, updated_at: new Date().toISOString() })
      .eq('id', sedeId);
    if (error) {
      console.warn('[gp_sedes] Error actualizando avance:', error.message);
      return false;
    }
    inFlightUnits.clear();
    return true;
  } catch (err) {
    console.warn('[gp_sedes] Excepción actualizando avance:', err);
    return false;
  }
}

