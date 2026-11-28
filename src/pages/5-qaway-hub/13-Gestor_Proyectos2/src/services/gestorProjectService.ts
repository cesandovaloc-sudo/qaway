import { supabase } from './supabaseClient';
import type { ProjectItem } from '../App';

type ProjectRow = {
  id: string;
  code: string;
  name: string;
  region?: string | null;
  subtext?: string | null;
  budget?: string | null;
  sponsor?: string | null;
  risk_level?: string | null;
  metodologia?: string | null;
  tenant_id?: string | null;
  central_unit_id?: string | null;
};

const fromRow = (row: ProjectRow): ProjectItem => ({
  id: row.id,
  code: row.code,
  name: row.name,
  region: row.region || 'Nacional',
  subtext: row.subtext || '',
  budget: row.budget || '',
  sponsor: row.sponsor || '',
  riskLevel: row.risk_level || 'Medio',
  metodologia: row.metodologia || '',
});

const toRow = (project: ProjectItem, tenantId?: string | null) => ({
  id: project.id,
  code: project.code,
  name: project.name,
  region: project.region,
  subtext: project.subtext || '',
  budget: project.budget || '',
  sponsor: project.sponsor || '',
  risk_level: project.riskLevel || 'Medio',
  metodologia: project.metodologia || '',
  ...(tenantId ? { tenant_id: tenantId } : {}),
  updated_at: new Date().toISOString(),
});

/**
 * P1 (gstack 08): dedup de peticiones en vuelo — si una lectura idéntica ya está
 * en curso, se comparte su promesa (evita duplicados por StrictMode/doble montaje
 * y por consumidores múltiples del mismo recurso en carga fría).
 */
const inFlightProjects = new Map<string, Promise<ProjectItem[]>>();

/**
 * Project persistence before Hub login integration.
 * tenantId is intentionally explicit and optional; it must not be inferred
 * from a session until the authentication phase is approved.
 */
export async function listGestorProjects(tenantId?: string | null): Promise<ProjectItem[]> {
  if (!supabase) return [];
  const db = supabase;
  const key = `tenant:${tenantId ?? 'all'}`;
  const existing = inFlightProjects.get(key);
  if (existing) return existing;
  const run = (async (): Promise<ProjectItem[]> => {
    // Fuente principal: public.gp_proyectos
    let gpQuery = db
      .from('gp_proyectos')
      .select(
        'id,empresa_id,codigo_proyecto,nombre,descripcion,tipo_proyecto_codigo,estado_codigo,presupuesto,ambito,metodologia,nivel_riesgo,patrocinador,metadata,legacy_source_id,created_at',
      )
      .is('is_deleted', false)
      .order('created_at', { ascending: true });
    if (tenantId) gpQuery = gpQuery.eq('empresa_id', tenantId);
    const { data: gpRows, error: gpError } = await gpQuery;

    if (!gpError && gpRows && gpRows.length > 0) {
      return (gpRows as any[]).map((r) => ({
        id: r.legacy_source_id || r.id,
        code: r.codigo_proyecto || r.id,
        name: r.nombre || r.codigo_proyecto || '',
        region: r.ambito || (r.metadata?.region as string) || 'Nacional',
        subtext: r.descripcion || '',
        budget: r.presupuesto != null ? String(r.presupuesto) : (r.metadata?.budget as string) || '',
        sponsor: r.patrocinador || '',
        riskLevel: r.nivel_riesgo || 'Medio',
        metodologia: r.metodologia || '',
        tipoProyectoCodigo: r.tipo_proyecto_codigo || undefined,
        estadoCodigo: (r.estado_codigo as ProjectItem['estadoCodigo']) || undefined,
      }));
    }

    // Fallback legado: gestor_proyectos solo si gp_proyectos no tiene filas
    let query = db
      .from('gestor_proyectos')
      .select('id,tenant_id,code,name,region,subtext,budget,sponsor,risk_level,metodologia,created_at,updated_at')
      .order('created_at', { ascending: true });
    if (tenantId) query = query.eq('tenant_id', tenantId);
    let respuesta = await query;
    if (respuesta.error) {
      let fallbackQuery = db
        .from('gestor_proyectos')
        .select('*')
        .order('created_at', { ascending: true });
      if (tenantId) fallbackQuery = fallbackQuery.eq('tenant_id', tenantId);
      respuesta = await fallbackQuery;
    }
    if (tenantId) {
      respuesta.data = (respuesta.data ?? []).filter((row: any) => row.tenant_id === tenantId);
    }
    if (respuesta.error) throw respuesta.error;
    return (respuesta.data ?? []).map((row) => fromRow(row as ProjectRow));
  })();
  inFlightProjects.set(key, run);
  try {
    return await run;
  } finally {
    inFlightProjects.delete(key);
  }
}

/**
 * Espejo mínimo en gp_proyectos. gp_tareas exige un proyecto_id UUID con RLS por
 * empresa; el id del frontend (`pX`) se guarda como legacy_source_id para que
 * gpTareasService pueda resolverlo. No siembra sedes ni datos operativos.
 */
async function asegurarGpProyecto(project: ProjectItem, tenantId?: string | null): Promise<void> {
  if (!supabase || !tenantId || !project.id) return;
  const db = supabase;
  const { data: existente } = await db
    .from('gp_proyectos')
    .select('id')
    .eq('empresa_id', tenantId)
    .eq('legacy_source_id', project.id)
    .is('is_deleted', false)
    .limit(1)
    .maybeSingle();
  if (existente) {
    const { error: updErr } = await db
      .from('gp_proyectos')
      .update({
        codigo_proyecto: project.code || project.id,
        nombre: project.name || project.code || project.id,
        tipo_proyecto_codigo: project.tipoProyectoCodigo ?? null,
      })
      .eq('id', existente.id);
    if (updErr) {
      console.warn('[Gestor Projects] no se pudo actualizar gp_proyectos:', updErr.message);
    }
    return;
  }
  const { error } = await db.from('gp_proyectos').insert({
    empresa_id: tenantId,
    codigo_proyecto: project.code || project.id,
    nombre: project.name || project.code || project.id,
    tipo_proyecto_codigo: project.tipoProyectoCodigo ?? null,
    legacy_source_id: project.id,
    metadata: { origen: 'gestor_proyectos' },
  });
  if (error) {
    console.warn('[Gestor Projects] no se pudo preparar gp_proyectos para tareas:', error.message);
  }
}

export async function upsertGestorProject(project: ProjectItem, tenantId?: string | null): Promise<boolean> {
  if (!supabase) return false;
  const { error } = await supabase.from('gestor_proyectos').upsert(toRow(project, tenantId));
  if (error) throw error;
  await asegurarGpProyecto(project, tenantId);
  return true;
}

export async function deleteGestorProject(projectId: string): Promise<boolean> {
  if (!supabase) return false;
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(projectId);
  await supabase
    .from('gp_proyectos')
    .update({ is_deleted: true, updated_at: new Date().toISOString() })
    .eq(isUuid ? 'id' : 'legacy_source_id', projectId);
  const { error } = await supabase.from('gestor_proyectos').delete().eq('id', projectId);
  if (error) throw error;
  return true;
}
