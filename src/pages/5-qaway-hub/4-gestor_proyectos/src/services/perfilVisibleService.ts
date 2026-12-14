/**
 * perfilVisibleService.ts — UNA SOLA lectura del perfil que ve el usuario.
 * =====================================================================
 * Antes el mismo dato se pedía tres veces, cada uno con su propio estado vacío:
 *   · Topbar.tsx            → getUser + users + tenants
 *   · PerfilTab.tsx         → getUser + users + tenants
 *   · EmpresaTab.tsx        → tenants + getUser + users
 * Resultado: al entrar al Gestor se veía "Cargando...", "Sin proyectos" y el
 * formulario de empresa en blanco durante unos milisegundos, hasta que cada
 * consulta respondía. Ese es el destello documentado en
 * docs/11-Soluciones_incidentes_hub/2-Popup_y_alta_tenant.md (punto 4) que el parche `cargandoNube` solo tapaba
 * en el Gantt.
 *
 * Aquí se resuelve UNA vez (caché en vuelo, patrón contextoSesion) y se
 * comparte con los tres consumidores. El shell de App.tsx espera a que esta
 * promesa termine antes de montar Sidebar/Topbar/canvas: no hay timeouts, no
 * hay localStorage como fuente y no se oculta lentitud.
 *
 * Sin cliente o sin sesión devuelve null (fail-closed), igual que el resto del
 * módulo. La caché se invalida solo en eventos de identidad.
 */

import { useEffect, useState } from 'react';
import { supabase } from './supabaseClient';
import { obtenerUsuarioSesion } from './contextoSesion';
import { consultaCacheada, invalidarCacheClave } from '../../../../../router/sessionCache';

export interface PerfilVisible {
  userId: string;
  nombre: string;
  email: string;
  rol: string;
  roleLabel: string;
  empresaLabel: string;
  areaNombre: string | null;
  initials: string;
  avatarUrl: string | null;
  /** Teléfono canónico de la persona, fuente única de comunicaciones ágiles. */
  phone: string | null;
  esPlataforma: boolean;
  tenantId: string;
  tenantNombre: string;
  /** Responsable real de la empresa (admin del tenant), no quien está mirando. */
  responsable: string;
  /** Contactos del tenant con su teléfono real de public.users, para wa.me. */
  contactos: Array<{ userId: string; nombre: string; email: string; rol: string; phone: string | null }>;
  /** Fila completa del tenant: la edición de empresa conserva branding/content/features. */
  tenant: {
    id: string;
    name: string;
    legal_name: string | null;
    branding: Record<string, unknown>;
    content: Record<string, unknown>;
    features: Record<string, unknown>;
  } | null;
}

let cachePerfil: PerfilVisible | null | undefined = undefined;
let enVuelo: Promise<PerfilVisible | null> | null = null;
let idPerfilCache: string | null = null;
let tenantIdCache: string | null = null;
const suscriptores = new Set<() => void>();

function nombreDe(fila: any, user: { email: string | null; user_metadata: Record<string, unknown> }): string {
  const completo = [fila?.full_name, fila?.last_name].filter(Boolean).join(' ').trim();
  return completo
    || String(user.user_metadata?.full_name || user.user_metadata?.nombre || user.user_metadata?.name || '')
    || user.email?.split('@')[0]
    || 'Usuario';
}

function inicialesDe(nombre: string): string {
  const palabras = nombre.split(/\s+/).filter(Boolean);
  return (palabras.length >= 2
    ? `${palabras[0]?.[0] ?? ''}${palabras[1]?.[0] ?? ''}`
    : nombre.slice(0, 2)
  ).toUpperCase();
}

async function resolver(): Promise<PerfilVisible | null> {
  if (!supabase) return null;
  const user = await obtenerUsuarioSesion();
  if (!user) return null;
  idPerfilCache = user.id;

  // Clave propia: HubAccessGuard y contextoSesion usan `user:<id>` con un select
  // SIN phone. Compartir clave hacía que esta lectura recibiera esa fila y el
  // campo del perfil apareciera vacío tras recargar, aunque users.phone exista.
  const { data: uRow } = await consultaCacheada(
    `user-perfil:${user.id}`,
    () => supabase!
      .from('core_users')
      .select('id, full_name, last_name, email, role, is_platform_admin, tenant_id, avatar_url, phone')
      .eq('id', user.id)
      .maybeSingle(),
  );

  const tenantId = uRow?.tenant_id == null ? '' : String(uRow.tenant_id);
  tenantIdCache = tenantId || null;
  const [{ data: tRow }, { data: usuarios }, { data: membresia }] = await Promise.all([
    tenantId
      ? consultaCacheada(
          `tenant:${tenantId}`,
          () => supabase!
            .from('core_tenants')
            .select('id, name, legal_name, status, branding, content, features')
            .eq('id', tenantId)
            .maybeSingle(),
        )
      : Promise.resolve({ data: null }),
    tenantId
      ? consultaCacheada(
          `tenant_users:${tenantId}`,
          () => supabase!
            .from('core_users')
            .select('id, full_name, last_name, email, role, phone')
            .eq('tenant_id', tenantId)
            .limit(50),
        )
      : Promise.resolve({ data: [] }),
    tenantId
      ? consultaCacheada(
          `user-area:${user.id}:${tenantId}`,
          () => supabase!
            .from('gp_sede_miembros')
            .select('sede_id, gp_sedes(nombre)')
            .eq('user_id', user.id)
            .eq('empresa_id', tenantId)
            .eq('status', 'active')
            .limit(1)
            .maybeSingle(),
        )
      : Promise.resolve({ data: null }),
  ]);

  const nombre = nombreDe(uRow, user);
  const tenantNombre = String(tRow?.legal_name || tRow?.name || '');
  const rol = String(uRow?.role || '');
  const rolMap: Record<string, string> = {
    admin: 'Administrador',
    editor: 'Editor',
    operativo: 'Operativo',
    viewer: 'Visor',
    visor: 'Visor',
    guest: 'Invitado',
  };
  const rolLegible = rolMap[rol.toLowerCase()] || rol || 'Usuario';
  const unidadJoin = (membresia as { gp_sedes?: { nombre?: string } | Array<{ nombre?: string }> } | null)?.gp_sedes;
  const areaNombre = Array.isArray(unidadJoin)
    ? (unidadJoin[0]?.nombre ? String(unidadJoin[0].nombre) : null)
    : (unidadJoin?.nombre ? String(unidadJoin.nombre) : null);

  const esPlataforma = uRow?.is_platform_admin === true;
  const roleLabel = esPlataforma
    ? 'Admin plataforma'
    : areaNombre
      ? `${areaNombre} · ${rolLegible}`
      : rolLegible;
  const empresaLabel = esPlataforma
    ? 'Admin plataforma'
    : tenantNombre
      ? `${tenantNombre} · ${rolLegible}`
      : rolLegible;

  // RLS users_tenant_read permite leer a los usuarios de la propia empresa.
  const filas = Array.isArray(usuarios) ? usuarios : [];
  const admin = filas.find((u: any) => u?.role === 'admin') || filas.find((u: any) => u?.id === user.id);
  const responsable = admin
    ? nombreDe(admin, user)
    : '';

  // Un solo listado de contactos del tenant con el teléfono real de users.
  // Lo consumen los botones wa.me del Gestor; nunca se inventa un número.
  const contactos = filas.map((u: any) => ({
    userId: String(u.id),
    nombre: nombreDe(u, user),
    email: String(u.email || ''),
    rol: String(u.role || ''),
    phone: u.phone == null ? null : String(u.phone),
  }));

  return {
    userId: user.id,
    nombre,
    email: String(uRow?.email || user.email || ''),
    rol,
    roleLabel,
    empresaLabel,
    areaNombre,
    initials: inicialesDe(nombre),
    avatarUrl: uRow?.avatar_url || null,
    phone: uRow?.phone == null ? null : String(uRow.phone),
    esPlataforma,
    tenantId,
    tenantNombre,
    responsable,
    contactos,
    tenant: tRow
      ? {
          id: String(tRow.id),
          name: String(tRow.name || ''),
          legal_name: tRow.legal_name == null ? null : String(tRow.legal_name),
          branding: (tRow.branding && typeof tRow.branding === 'object' ? tRow.branding : {}) as Record<string, unknown>,
          content: (tRow.content && typeof tRow.content === 'object' ? tRow.content : {}) as Record<string, unknown>,
          features: (tRow.features && typeof tRow.features === 'object' ? tRow.features : {}) as Record<string, unknown>,
        }
      : null,
  };
}

/** Perfil visible compartido: una sola resolución mientras el shell arranca. */
export async function cargarPerfilVisible(): Promise<PerfilVisible | null> {
  if (cachePerfil !== undefined) return cachePerfil;
  if (!enVuelo) {
    enVuelo = resolver()
      .then((p) => { cachePerfil = p; return p; })
      .finally(() => { enVuelo = null; });
  }
  return enVuelo;
}

/** Fuerza re-resolución (cambio de identidad o datos de empresa guardados). */
export function invalidarPerfilVisible(): void {
  cachePerfil = undefined;
  enVuelo = null;
  if (idPerfilCache) invalidarCacheClave(`user-perfil:${idPerfilCache}`);
  if (tenantIdCache) invalidarCacheClave(`tenant:${tenantIdCache}`);
  suscriptores.forEach((actualizar) => actualizar());
}

if (supabase) {
  try {
    supabase.auth.onAuthStateChange((evento) => {
      if (evento === 'SIGNED_IN' || evento === 'SIGNED_OUT' || evento === 'USER_UPDATED') {
        invalidarPerfilVisible();
      }
    });
  } catch { /* entornos sin auth real */ }
}

/**
 * Hook de lectura. Arranca con la caché ya resuelta si existe: por eso los
 * consumidores montados después del gate (Configuración) no muestran estados
 * vacíos. `recargar` refresca en silencio, sin volver a poner `cargando`.
 */
export function usePerfilVisible(): {
  perfil: PerfilVisible | null;
  cargando: boolean;
  recargar: () => Promise<PerfilVisible | null>;
} {
  const [perfil, setPerfil] = useState<PerfilVisible | null | undefined>(cachePerfil);
  useEffect(() => {
    let vigente = true;
    const actualizar = () => {
      cargarPerfilVisible().then((p) => { if (vigente) setPerfil(p); });
    };
    suscriptores.add(actualizar);
    actualizar();
    return () => { vigente = false; suscriptores.delete(actualizar); };
  }, []);

  const recargar = async () => {
    invalidarPerfilVisible();
    const p = await cargarPerfilVisible();
    setPerfil(p);
    return p;
  };

  return { perfil: perfil ?? null, cargando: perfil === undefined, recargar };
}
