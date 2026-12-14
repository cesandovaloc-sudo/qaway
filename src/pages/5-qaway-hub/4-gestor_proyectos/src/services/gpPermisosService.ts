/**
 * gpPermisosService.ts — Etapa 6-B
 * ================================
 * Permisos granulares del modelo del Gestor de Proyectos (decisión del
 * responsable, 17-nov), codificados TAL CUAL:
 *
 *   · La PLATAFORMA accede a todo.
 *   · El tenant admin es el ÚNICO admin de su empresa (rol 'admin' de la app).
 *   · Roles de empresa: admin | editor | operativo | visor (visor no modifica nada).
 *   · Los permisos DELICADOS nunca vienen en el rol grueso: viven en
 *     `user_app_roles.permissions` (jsonb) — llaves v1:
 *       gp.crear_proyecto · gp.editar_proyecto · gp.administrar_edt · gp.registrar_personas
 *   · "Totales" = editor + todas las llaves.
 *   · Tareas: todos los roles de escritura (admin/editor/operativo) crean tareas;
 *     admin/editor editan ajenas; cada quien edita lo suyo (created_by).
 *   · EDT = DELICADO (admin o gp.administrar_edt).
 *
 * Lectura del perfil: fila PROPIA de public.user_app_roles (RLS `uar_own_read`:
 * user_id = auth.uid()) filtrada por app_id = app_catalog('gestor-proyectos').
 * Sin DDL nuevo: las políticas vivas del Hub bastan. El ADMIN de tenant lee a
 * los usuarios de su empresa (RLS `users_tenant_read`) y edita sus roles
 * (RLS `uar_tenant_admin_manage`) — la pantalla de permisos curables escribe
 * directo, y la DB sigue siendo el mando real (el gating de UI es UX).
 *
 * Sesión: reutiliza resolverContextoSesion() (Etapa 4). SIN sesión (modo local
 * explícito del shell) el servicio devuelve null y el llamador mantiene su
 * comportamiento actual. CON sesión sin rol legible ⇒ capacidades de solo
 * lectura (fail-closed).
 *
 * Normalización de vocabulario: el Hub nombra roles viewer/guest; el Gestor usa
 * visor/operativo. Solo-lectura reconocida: visor | viewer | guest. Escritura:
 * admin | editor | operativo. Cualquier otro valor (o rol ausente) ⇒ solo lectura.
 */

import { useEffect, useState } from 'react';
import { supabase } from './supabaseClient';
import { APP_SLUG, resolverContextoSesion } from './contextoSesion';
import { getAppIdCacheado } from '../../../../../config/appCatalogCache';

/** Llaves delicadas v1 (curables por el admin de la empresa en la UI). */
export const LLAVES_V1 = [
  'gp.crear_proyecto',
  'gp.editar_proyecto',
  'gp.eliminar_proyecto',
  'gp.administrar_edt',
  'gp.registrar_personas',
  'gp.administrar_organizacion',
] as const;

export type LlavePermiso = (typeof LLAVES_V1)[number];

/** Vocabulario oficial del Gestor para roles de empresa. */
export const ROLES_GP = ['admin', 'editor', 'operativo', 'visor'] as const;

export type RolGp = (typeof ROLES_GP)[number];

/**
 * Llaves mínimas que trae cada rol al asignarse. Son los mínimos para que el
 * rol haga lo que promete, NO todas las llaves.
 *   · admin: todo por rol (`CAPACIDADES_TOTALES`), no necesita llaves.
 *   · editor: edita proyectos y administra la estructura EDT.
 *   · operativo y visor: ninguna llave delicada.
 * Así el admin elige un rol y no marca permiso por permiso.
 */
export const LLAVES_POR_ROL: Record<RolGp, readonly LlavePermiso[]> = {
  admin: [],
  editor: ['gp.editar_proyecto', 'gp.administrar_edt'],
  operativo: [],
  visor: [],
};

/** Llaves mínimas del rol; un rol desconocido no trae ninguna. */
export function llavesMinimasDe(rol: string | null | undefined): LlavePermiso[] {
  const clave = String(rol ?? '').trim().toLowerCase() as RolGp;
  return [...(LLAVES_POR_ROL[clave] ?? [])];
}

/**
 * Nombre visible de cada rol, en español. La base guarda la clave corta
 * (`admin`, `viewer`…); el usuario nunca ve la clave en inglés.
 */
export const ETIQUETA_ROL: Record<string, string> = {
  admin: 'Administrador',
  editor: 'Editor',
  operativo: 'Operativo',
  visor: 'Visor',
  viewer: 'Visor (solo lectura)',
  guest: 'Invitado (consulta limitada)',
  member: 'Miembro',
};

/** Devuelve el nombre visible del rol; si no se conoce, muestra la clave tal cual. */
export function etiquetaRol(rol: string | null | undefined): string {
  const clave = String(rol ?? '').trim().toLowerCase();
  return ETIQUETA_ROL[clave] ?? (clave || 'Sin rol');
}

const ROLES_SOLO_LECTURA: readonly string[] = ['visor', 'viewer', 'guest'];
const ROLES_ESCRITURA: readonly string[] = ['admin', 'editor', 'operativo'];

export interface PerfilGp {
  userId: string;
  tenantId: string | null;
  esPlataforma: boolean;
  /** Rol crudo en user_app_roles para la app gestor-proyectos (null si no tiene fila). */
  rol: string | null;
  /** Llaves delicadas resueltas del jsonb permissions (curadas por el admin). */
  permisos: string[];
}

export interface CapacidadesGp {
  crearProyecto: boolean;
  editarProyecto: boolean;
  eliminarProyecto: boolean;
  administrarEdt: boolean;
  registrarPersonas: boolean;
  /** Administra la pestaña Organización y Sedes (áreas, sedes y sus dos checks). */
  administrarOrganizacion: boolean;
  crearTarea: boolean;
  editarTareaAjena: boolean;
  editarPropio: boolean;
  /** Administra la pestaña Permisos (tenant admin o plataforma). */
  administrarPermisos: boolean;
}

// ---------------------------------------------------------------------------
// Capa PURA (sin red): normalización y matriz del modelo
// ---------------------------------------------------------------------------

/**
 * `permissions` jsonb: se acepta el shape OBJETO ({"gp.x": true}) — el vivo hoy —
 * y por robustez también array de strings. Nunca se inventan llaves.
 */
export function permisosDesdeJsonb(valor: unknown): string[] {
  if (Array.isArray(valor)) {
    return valor.filter((v): v is string => typeof v === 'string' && v.trim() !== '');
  }
  if (valor && typeof valor === 'object') {
    return Object.entries(valor as Record<string, unknown>)
      .filter(([, v]) => v !== false && v !== null && v !== undefined)
      .map(([k]) => k)
      .filter((k) => k.trim() !== '');
  }
  return [];
}

const CAPACIDADES_VACIAS: CapacidadesGp = {
  crearProyecto: false,
  editarProyecto: false,
  eliminarProyecto: false,
  administrarEdt: false,
  registrarPersonas: false,
  administrarOrganizacion: false,
  crearTarea: false,
  editarTareaAjena: false,
  editarPropio: false,
  administrarPermisos: false,
};

const CAPACIDADES_TOTALES: CapacidadesGp = {
  crearProyecto: true,
  editarProyecto: true,
  eliminarProyecto: true,
  administrarEdt: true,
  registrarPersonas: true,
  administrarOrganizacion: true,
  crearTarea: true,
  editarTareaAjena: true,
  editarPropio: true,
  administrarPermisos: true,
};

/** Matriz del modelo (pura, testeable). `conSesion=false` ⇒ fail-closed total. */
export function capacidadesDe(
  rol: string | null,
  permisos: readonly string[],
  esPlataforma: boolean,
  conSesion = true,
): CapacidadesGp {
  if (!conSesion) return CAPACIDADES_VACIAS;
  if (esPlataforma) return CAPACIDADES_TOTALES;
  if (rol === 'admin') return CAPACIDADES_TOTALES; // único admin de su empresa
  if (ROLES_SOLO_LECTURA.includes(rol ?? '')) return CAPACIDADES_VACIAS;
  if (!ROLES_ESCRITURA.includes(rol ?? '')) return CAPACIDADES_VACIAS; // rol nulo/desconocido
  const llaves = new Set(permisos);
  return {
    crearProyecto: llaves.has('gp.crear_proyecto'),
    editarProyecto: llaves.has('gp.editar_proyecto'),
    eliminarProyecto: llaves.has('gp.eliminar_proyecto'),
    administrarEdt: llaves.has('gp.administrar_edt'),
    registrarPersonas: llaves.has('gp.registrar_personas'),
    administrarOrganizacion: llaves.has('gp.administrar_organizacion'),
    crearTarea: true,
    editarTareaAjena: rol === 'editor',
    editarPropio: true,
    administrarPermisos: false,
  };
}

// ---------------------------------------------------------------------------
// Perfil propio (caché invalidable, patrón contextoSesion)
// ---------------------------------------------------------------------------

let cachePerfil: PerfilGp | null | undefined = undefined;
let enVueloPerfil: Promise<PerfilGp | null> | null = null;

async function resolverPerfil(): Promise<PerfilGp | null> {
  if (!supabase) return null; // modo local / pruebas sin cliente
  let ctx: Awaited<ReturnType<typeof resolverContextoSesion>> = null;
  let appRes: Awaited<ReturnType<typeof getAppIdCacheado>> = { data: null, error: null };
  try {
    [ctx, appRes] = await Promise.all([
      resolverContextoSesion(),
      getAppIdCacheado(APP_SLUG, supabase),
    ]);
  } catch {
    return null; // sin sesión no hay perfil GP (fail-closed para el llamador)
  }
  if (!ctx) return null;
  const base: PerfilGp = {
    userId: ctx.userId,
    tenantId: ctx.tenantId,
    esPlataforma: ctx.esPlataforma,
    rol: null,
    permisos: [],
  };
  // id de app_catalog compartido con HubAccessGuard en paralelo.
  const { data: app, error: appError } = appRes;
  if (appError || !app?.id) return base;
  const appId = app.id;
  const { data: fila, error: filaError } = await supabase
    .from('core_user_app_roles')
    .select('role,permissions')
    .eq('user_id', ctx.userId)
    .eq('app_id', appId)
    .maybeSingle();
  if (filaError || !fila) return base;
  const r = fila as { role?: unknown; permissions?: unknown };
  return {
    ...base,
    rol: typeof r.role === 'string' ? r.role : null,
    permisos: permisosDesdeJsonb(r.permissions),
  };
}

export async function cargarPerfilGp(): Promise<PerfilGp | null> {
  if (cachePerfil !== undefined) return cachePerfil;
  if (!enVueloPerfil) {
    enVueloPerfil = resolverPerfil()
      .then((p) => {
        cachePerfil = p;
        return p;
      })
      .finally(() => {
        enVueloPerfil = null;
      });
  }
  return enVueloPerfil;
}

/** Fuerza re-resolución (tras curar permisos o cambiar de sesión). */
export function invalidarPerfilGp(): void {
  cachePerfil = undefined;
  enVueloPerfil = null;
}

/** Tenant ya resuelto en caché, sin esperar la promesa (para claves de storage local). */
export function tenantIdGpEnCache(): string | null {
  return cachePerfil?.tenantId ?? null;
}

// La caché del perfil depende de la sesión del Hub: al cambiar de cuenta debe
// re-resolverse, o un tenant nuevo heredaría el tenant del perfil anterior.
// Solo en eventos de identidad (NO INITIAL_SESSION/TOKEN_REFRESHED): invalidar
// en cada evento dejaba la caché vacía mientras el estado React seguía con el
// tenant anterior, y las claves de storage apuntaban a '__sin_tenant__'.
if (supabase) {
  try {
    supabase.auth.onAuthStateChange((evento) => {
      if (evento === 'SIGNED_IN' || evento === 'SIGNED_OUT' || evento === 'USER_UPDATED') {
        invalidarPerfilGp();
      }
    });
  } catch {}
}

/** Hook de lectura para pantallas: perfil + capacidades derivadas. */
export function usePerfilGp(): { perfil: PerfilGp | null; cargando: boolean; capacidades: CapacidadesGp } {
  const [perfil, setPerfil] = useState<PerfilGp | null | undefined>(undefined);
  useEffect(() => {
    let vigente = true;
    cargarPerfilGp().then((p) => {
      if (vigente) setPerfil(p);
    });
    return () => {
      vigente = false;
    };
  }, []);
  const cargando = perfil === undefined;
  return {
    perfil: perfil ?? null,
    cargando,
    capacidades:
      !cargando && perfil
        ? capacidadesDe(perfil.rol, perfil.permisos, perfil.esPlataforma, true)
        : CAPACIDADES_VACIAS,
  };
}

/**
 * Contrato único para cualquier módulo del Gestor (actual o futuro).
 * Fail-closed: mientras `cargando` sea true o exista sesión (`perfil !== null`),
 * exige las capacidades reales del rol + llaves delicadas (`LLAVES_V1`).
 * Solo en modo local sin sesión (`!cargando && !perfil`) conserva operación libre.
 */
export interface PermisosGpModulo {
  perfil: PerfilGp | null;
  cargando: boolean;
  aplicarPermisos: boolean;
  capacidades: CapacidadesGp;
  puedeCrearProyecto: boolean;
  puedeEditarProyecto: boolean;
  puedeEliminarProyecto: boolean;
  puedeAdministrarEdt: boolean;
  puedeRegistrarPersonas: boolean;
  puedeCrearTarea: boolean;
  puedeEditarTareaAjena: boolean;
  puedeEditarPropio: boolean;
  puedeAdministrarPermisos: boolean;
  puedeRestablecerLineaBase: (bloquearSoloAdmin: boolean) => boolean;
}

export function evaluarPermisosModulo(
  perfil: PerfilGp | null,
  cargando: boolean,
  capacidades: CapacidadesGp,
): PermisosGpModulo {
  const aplicarPermisos = cargando || Boolean(perfil);
  return {
    perfil,
    cargando,
    aplicarPermisos,
    capacidades,
    puedeCrearProyecto: !aplicarPermisos || capacidades.crearProyecto,
    puedeEditarProyecto: !aplicarPermisos || capacidades.editarProyecto,
    puedeEliminarProyecto: !aplicarPermisos || capacidades.eliminarProyecto,
    puedeAdministrarEdt: !aplicarPermisos || capacidades.administrarEdt,
    puedeRegistrarPersonas: !aplicarPermisos || capacidades.registrarPersonas,
    puedeCrearTarea: !aplicarPermisos || capacidades.crearTarea,
    puedeEditarTareaAjena: !aplicarPermisos || capacidades.editarTareaAjena,
    puedeEditarPropio: !aplicarPermisos || capacidades.editarPropio,
    puedeAdministrarPermisos: !aplicarPermisos || capacidades.administrarPermisos,
    puedeRestablecerLineaBase: (bloquearSoloAdmin: boolean) =>
      !aplicarPermisos ||
      !bloquearSoloAdmin ||
      Boolean(perfil?.esPlataforma) ||
      perfil?.rol === 'admin',
  };
}

/** Hook único recomendado para todo módulo nuevo o existente del Gestor. */
export function usePermisosGpModulo(): PermisosGpModulo {
  const { perfil, cargando, capacidades } = usePerfilGp();
  return evaluarPermisosModulo(perfil, cargando, capacidades);
}

// ---------------------------------------------------------------------------
// Administración de permisos (solo admin de la empresa / plataforma)
// ---------------------------------------------------------------------------

export interface UsuarioEmpresa {
  id: string;
  email: string | null;
  nombre: string | null;
  phone: string | null;
  mustChangePassword: boolean;
  rol: string | null;
  permisos: string[];
  /** ¿Tiene fila en user_app_roles para esta app? */
  tieneFila: boolean;
  /** Estado de membresía en la empresa ('active' | 'invited'). */
  membershipStatus?: 'active' | 'invited';
}

export type ResultadoUsuarios =
  | { estado: 'lista'; usuarios: UsuarioEmpresa[] }
  | { estado: 'error'; mensaje: string };

/** Directorio de la empresa con su rol GP y llaves (RLS: users_tenant_read + uar_tenant_admin_manage). */
export async function listarUsuariosEmpresa(): Promise<ResultadoUsuarios> {
  if (!supabase) return { estado: 'error', mensaje: 'Sin cliente Supabase (modo local).' };
  const perfil = await cargarPerfilGp();
  if (!perfil) return { estado: 'error', mensaje: 'Sin sesión de Qaway Hub: inicia sesión para administrar permisos.' };
  if (!perfil.esPlataforma && perfil.rol !== 'admin') {
    return { estado: 'error', mensaje: 'Solo el admin de la empresa (o la plataforma) administra permisos.' };
  }
  if (!perfil.tenantId) {
    return { estado: 'error', mensaje: 'La cuenta no tiene empresa asignada (public.users.tenant_id NULL).' };
  }
  const { data: app, error: appError } = await getAppIdCacheado(APP_SLUG, supabase);
  if (appError || !app) {
    return { estado: 'error', mensaje: 'No se pudo resolver la app gestor-proyectos en app_catalog.' };
  }
  const appId = app?.id ?? '';
  if (!appId) return { estado: 'error', mensaje: 'La app gestor-proyectos no tiene id en app_catalog.' };

  const [usersRes, rolesRes, membershipsRes] = await Promise.all([
    supabase.from('core_users').select('id,email,full_name,last_name,phone,must_change_password').eq('tenant_id', perfil.tenantId),
    supabase.from('core_user_app_roles').select('user_id,role,permissions').eq('app_id', appId).eq('tenant_id', perfil.tenantId),
    supabase.from('core_tenant_memberships').select('user_id,status').eq('tenant_id', perfil.tenantId).in('status', ['active', 'invited']),
  ]);
  if (usersRes.error) {
    return { estado: 'error', mensaje: `No se pudo leer el directorio de la empresa: ${usersRes.error.message}` };
  }
  if (rolesRes.error) {
    return { estado: 'error', mensaje: `No se pudo leer los roles de la app: ${rolesRes.error.message}` };
  }

  const baseUsers = (usersRes.data ?? []) as Array<Record<string, unknown>>;
  const baseIds = new Set(baseUsers.map((u) => (typeof u.id === 'string' ? u.id : '')).filter(Boolean));
  const extraIds = Array.from(new Set([
    ...((rolesRes.data ?? []) as Array<{ user_id?: unknown }>).map((r) => (typeof r.user_id === 'string' ? r.user_id : '')),
    ...((membershipsRes.data ?? []) as Array<{ user_id?: unknown }>).map((m) => (typeof m.user_id === 'string' ? m.user_id : '')),
  ].filter((id) => id !== '' && !baseIds.has(id))));

  let allUsers = baseUsers;
  if (extraIds.length > 0) {
    const extraRes = await supabase
      .from('core_users')
      .select('id,email,full_name,last_name,phone,must_change_password')
      .in('id', extraIds);
    if (!extraRes.error && Array.isArray(extraRes.data)) {
      allUsers = [...baseUsers, ...(extraRes.data as Array<Record<string, unknown>>)];
    }
  }

  const estadoPorUsuario = new Map<string, 'active' | 'invited'>();
  ((membershipsRes.data ?? []) as Array<{ user_id?: unknown; status?: unknown }>).forEach((m) => {
    if (typeof m.user_id === 'string' && (m.status === 'active' || m.status === 'invited')) {
      estadoPorUsuario.set(m.user_id, m.status);
    }
  });

  const rolesPorUsuario = new Map<string, { rol: string | null; permisos: string[] }>();
  ((rolesRes.data ?? []) as Array<{ user_id?: unknown; role?: unknown; permissions?: unknown }>).forEach((r) => {
    if (typeof r.user_id === 'string' && r.user_id.trim() !== '') {
      rolesPorUsuario.set(r.user_id, {
        rol: typeof r.role === 'string' ? r.role : null,
        permisos: permisosDesdeJsonb(r.permissions),
      });
    }
  });

  const usuarios: UsuarioEmpresa[] = allUsers
    .map((u) => {
      const id = typeof u.id === 'string' ? u.id : '';
      const nombre = [u.full_name, u.last_name]
        .filter((v) => typeof v === 'string' && (v as string).trim() !== '')
        .map(String)
        .join(' ')
        .trim();
      const datos = rolesPorUsuario.get(id);
      return {
        id,
        email: typeof u.email === 'string' ? u.email : null,
        nombre: nombre || null,
        phone: typeof u.phone === 'string' && u.phone.trim() !== '' ? u.phone.trim() : null,
        mustChangePassword: u.must_change_password === true,
        rol: datos?.rol ?? null,
        permisos: datos?.permisos ?? [],
        tieneFila: Boolean(datos),
        membershipStatus: estadoPorUsuario.get(id) ?? 'active',
      };
    })
    .filter((u) => u.id !== '');
  return { estado: 'lista', usuarios };
}

export type ResultadoGuardado = { ok: true } | { ok: false; mensaje: string };

/**
 * Guarda rol + llaves de un usuario de la empresa (jsonb shape objeto {"gp.x": true}).
 * RLS real: `uar_tenant_admin_manage` (is_tenant_admin ∧ tenant propio). Fallo ⇒ mensaje honesto.
 */
export async function guardarRolGp(p: {
  userId: string;
  tenantId: string;
  rol: string;
  permisos: string[];
}): Promise<ResultadoGuardado> {
  if (!supabase) return { ok: false, mensaje: 'Sin cliente Supabase (modo local).' };
  const perfil = await cargarPerfilGp();
  if (!perfil) return { ok: false, mensaje: 'Sin sesión de Qaway Hub.' };
  if (!perfil.esPlataforma && perfil.rol !== 'admin') {
    return { ok: false, mensaje: 'Solo el admin de la empresa (o la plataforma) administra permisos.' };
  }
  const { data: app, error: appError } = await getAppIdCacheado(APP_SLUG, supabase);
  if (appError || !app) return { ok: false, mensaje: 'No se pudo resolver la app en app_catalog.' };
  const appId = app?.id ?? '';
  if (!appId) return { ok: false, mensaje: 'La app gestor-proyectos no tiene id en app_catalog.' };

  const permisosJsonb: Record<string, boolean> = {};
  p.permisos.forEach((k) => {
    permisosJsonb[k] = true;
  });

  const { data: existente } = await supabase
    .from('core_user_app_roles')
    .select('id')
    .eq('user_id', p.userId)
    .eq('app_id', appId)
    .maybeSingle();

  if (existente && (existente as { id?: unknown }).id) {
    const { error } = await supabase
      .from('core_user_app_roles')
      .update({ role: p.rol, permissions: permisosJsonb })
      .eq('id', String((existente as { id?: unknown }).id));
    if (error) return { ok: false, mensaje: `No se pudo guardar: ${error.message}` };
  } else {
    const { error } = await supabase.from('core_user_app_roles').insert({
      user_id: p.userId,
      app_id: appId,
      tenant_id: p.tenantId,
      role: p.rol,
      permissions: permisosJsonb,
    });
    if (error) return { ok: false, mensaje: `No se pudo crear el rol: ${error.message}` };
  }
  invalidarPerfilGp();
  return { ok: true };
}
