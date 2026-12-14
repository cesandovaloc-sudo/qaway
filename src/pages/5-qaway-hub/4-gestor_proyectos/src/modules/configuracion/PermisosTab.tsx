/**
 * PermisosTab.tsx (configuracion) — Etapa 6-B
 * ===========================================
 * Pantalla de PERMISOS CURABLES del modelo del Gestor: el admin de la empresa
 * asigna rol (admin/editor/operativo/visor) y las llaves delicadas v1
 * (gp.crear_proyecto · gp.editar_proyecto · gp.administrar_edt ·
 * gp.registrar_personas) a los usuarios de su tenant. Escritura directa a
 * public.user_app_roles (RLS uar_tenant_admin_manage manda en la DB).
 *
 * Estética propia del Gestor (tabla simple, sin inspiración de productos ajenos).
 * Estados honestos: sin sesión, sin permiso, directorio vacío, error de red.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, CheckCircle2, CheckSquare, ChevronDown, ChevronRight, Clock, Copy, FolderKanban, Key, KeyRound, Layers, Mail, Pencil, Plus, Save, Search, Send, ShieldAlert, ShieldCheck, Trash2, UserPlus, Users, X } from 'lucide-react';
import { supabase } from '../../services/supabaseClient';
import { APP_SLUG } from '../../services/contextoSesion';
import { aNodosJerarquia, listarUnidadesParaJerarquia } from '../../services/organizacionJerarquiaLectura';
import { esAreaSoloMatriz, nombreRaizSucursal } from '../../services/organizacionEscritura';
import { calcularNumeracion } from '../../services/organizacionJerarquia';
import { getParametrosCronograma, saveParametrosCronograma } from '../../services/gpCronogramaConfigService';
import SelectEstilizado, { type SelectOption } from './SelectEstilizado';
import { PAISES } from '@/config/paises';
import {
  LLAVES_V1,
  ROLES_GP,
  etiquetaRol,
  llavesMinimasDe,
  listarUsuariosEmpresa,
  guardarRolGp,
  usePerfilGp,
  type LlavePermiso,
  type UsuarioEmpresa,
} from '../../services/gpPermisosService';

type EstadoCarga =
  | { fase: 'cargando' }
  | { fase: 'lista'; usuarios: UsuarioEmpresa[] }
  | { fase: 'error'; mensaje: string };

interface Borrador {
  rol: string;
  permisos: string[];
}

const ETIQUETAS_LLAVE: Record<string, string> = {
  'gp.crear_proyecto': 'Crear proyecto',
  'gp.editar_proyecto': 'Editar proyecto',
  'gp.eliminar_proyecto': 'Eliminar proyecto',
  'gp.administrar_edt': 'Administrar EDT',
  'gp.registrar_personas': 'Registrar / invitar personas',
  'gp.administrar_organizacion': 'Administrar organización y sedes',
};

interface DefinicionPermisoEsquema {
  id: string;
  grupo: 'Proyectos' | 'Estructura EDT' | 'Tareas y Seguimiento' | 'Equipo y Gobernanza' | 'Organización';
  nombre: string;
  descripcion: string;
  rolesBase: string[];
  llaveCurable?: LlavePermiso;
}

const ESQUEMA_PERMISOS: DefinicionPermisoEsquema[] = [
  {
    id: 'crear_proyecto',
    grupo: 'Proyectos',
    nombre: 'Crear proyectos',
    descripcion: 'Permite crear nuevos proyectos y definir su alcance inicial.',
    rolesBase: ['admin'],
    llaveCurable: 'gp.crear_proyecto',
  },
  {
    id: 'editar_proyecto',
    grupo: 'Proyectos',
    nombre: 'Editar información del proyecto',
    descripcion: 'Modifica nombre, fechas, sedes y parámetros generales del proyecto.',
    rolesBase: ['admin', 'editor'],
    llaveCurable: 'gp.editar_proyecto',
  },
  {
    id: 'eliminar_proyecto',
    grupo: 'Proyectos',
    nombre: 'Eliminar proyectos',
    descripcion: 'Permite eliminar permanentemente proyectos y sus datos asociados (permiso especial).',
    rolesBase: ['admin'],
    llaveCurable: 'gp.eliminar_proyecto',
  },
  {
    id: 'consultar_proyecto',
    grupo: 'Proyectos',
    nombre: 'Consultar proyectos de la empresa',
    descripcion: 'Acceso de lectura al resumen, cronograma y reportes del tenant.',
    rolesBase: ['admin', 'editor', 'operativo', 'visor'],
  },
  {
    id: 'administrar_edt',
    grupo: 'Estructura EDT',
    nombre: 'Administrar estructura EDT',
    descripcion: 'Crea, reorganiza o elimina componentes, hitos y entregables en el Gantt.',
    rolesBase: ['admin', 'editor'],
    llaveCurable: 'gp.administrar_edt',
  },
  {
    id: 'restablecer_linea_base',
    grupo: 'Estructura EDT',
    nombre: 'Restablecer Línea Base oficial',
    descripcion: 'Permite recalibrar o limpiar las fechas congeladas de Línea Base aprobada en el Gantt.',
    rolesBase: ['admin'],
  },
  {
    id: 'crear_tarea',
    grupo: 'Tareas y Seguimiento',
    nombre: 'Crear tareas y actividades',
    descripcion: 'Registra nuevas tareas operativas dentro de los proyectos asignados.',
    rolesBase: ['admin', 'editor', 'operativo'],
  },
  {
    id: 'editar_propio',
    grupo: 'Tareas y Seguimiento',
    nombre: 'Editar tareas propias',
    descripcion: 'Actualiza el avance, fechas y estado de las tareas creadas por el usuario.',
    rolesBase: ['admin', 'editor', 'operativo'],
  },
  {
    id: 'editar_ajena',
    grupo: 'Tareas y Seguimiento',
    nombre: 'Editar tareas de otros integrantes',
    descripcion: 'Modifica tareas y avances asignados a cualquier miembro del equipo.',
    rolesBase: ['admin', 'editor'],
  },
  {
    id: 'registrar_personas',
    grupo: 'Equipo y Gobernanza',
    nombre: 'Registrar / invitar personas y equipos',
    descripcion: 'Agrega integrantes en el módulo Equipo y habilita responsables operativos.',
    rolesBase: ['admin'],
    llaveCurable: 'gp.registrar_personas',
  },
  {
    id: 'administrar_organizacion',
    grupo: 'Organización',
    nombre: 'Administrar organización y sedes',
    descripcion: 'Crea y edita las áreas del Paso 1, las áreas propias de cada sede y los datos de las sedes. No incluye eliminar la empresa ni asignar roles.',
    rolesBase: ['admin'],
    llaveCurable: 'gp.administrar_organizacion',
  },
  {
    id: 'administrar_permisos',
    grupo: 'Equipo y Gobernanza',
    nombre: 'Administrar permisos de la empresa',
    descripcion: 'Asigna roles y llaves delicadas sobre el directorio de usuarios del tenant.',
    rolesBase: ['admin'],
  },
];

const PERMISOS_CACHE = new Map<string, UsuarioEmpresa[]>();

export default function PermisosTab() {
  const { perfil, capacidades } = usePerfilGp();
  const [estado, setEstado] = useState<EstadoCarga>(() => {
    const t = perfil?.tenantId;
    const cached = t ? PERMISOS_CACHE.get(t) : undefined;
    if (cached) return { fase: 'lista', usuarios: cached };
    return { fase: 'cargando' };
  });
  const [borradores, setBorradores] = useState<Record<string, Borrador>>(() => {
    const t = perfil?.tenantId;
    const cached = t ? PERMISOS_CACHE.get(t) : undefined;
    if (!cached) return {};
    const iniciales: Record<string, Borrador> = {};
    cached.forEach((u) => {
      iniciales[u.id] = { rol: u.rol ?? 'visor', permisos: [...u.permisos] };
    });
    return iniciales;
  });
  const [guardandoId, setGuardandoId] = useState<string | null>(null);
  const [llaveEditando, setLlaveEditando] = useState<LlavePermiso | null>(null);
  const [subTabPermisos, setSubTabPermisos] = useState<'registrar' | 'llaves' | 'usuarios'>('registrar');
  // Abre en el rol de menor permiso: nada aparece marcado por defecto.
  const [rolSeleccionado, setRolSeleccionado] = useState<'admin' | 'editor' | 'operativo' | 'visor'>('visor');
  const [usuarioSeleccionadoId, setUsuarioSeleccionadoId] = useState<string>('');
  const [invitarAbierto, setInvitarAbierto] = useState(false);
  const [metodoAlta, setMetodoAlta] = useState<'correo' | 'directo'>('directo');
  const [inviteModo, setInviteModo] = useState<'uno' | 'varios'>('uno');
  const [inviteNombre, setInviteNombre] = useState('');
  const [inviteApellido, setInviteApellido] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteTelefono, setInviteTelefono] = useState('');
  const [inviteClave, setInviteClave] = useState('');
  // Un usuario nuevo nace como Visor (solo lectura), sin llaves marcadas.
  // El admin sube el rol y marca llaves de forma explícita.
  const [inviteRol, setInviteRol] = useState<'editor' | 'viewer' | 'guest'>('viewer');
  const [inviteUnidadId, setInviteUnidadId] = useState('');
  const [inviteUnidadLote, setInviteUnidadLote] = useState('');
  const [inviteRolLote, setInviteRolLote] = useState<'editor' | 'viewer' | 'guest'>('viewer');
  const [pegarLoteAbierto, setPegarLoteAbierto] = useState(false);
  const [textoPegadoLote, setTextoPegadoLote] = useState('');
  const [unidadesArea, setUnidadesArea] = useState<SelectOption[]>([]);
  const [sedesSinAreas, setSedesSinAreas] = useState<string[]>([]);
  const [inviteFilas, setInviteFilas] = useState<Array<{ id: string; nombre: string; apellido: string; email: string; telefono: string; clave: string; rol: 'editor' | 'viewer' | 'guest'; unidadId: string }>>([
    { id: 'fila-1', nombre: '', apellido: '', email: '', telefono: '', clave: '', rol: 'viewer', unidadId: '' },
  ]);
  const [credencialesCreadas, setCredencialesCreadas] = useState<Array<{ tipo: 'directo' | 'correo' | 'vinculado'; nombre: string; email: string; telefono: string; password: string; enviado?: boolean }>>([]);
  const [copiadoIdx, setCopiadoIdx] = useState<number | null>(null);
  const [copiadoResumen, setCopiadoResumen] = useState(false);
  const [llavesMenuAbiertoId, setLlavesMenuAbiertoId] = useState<string | null>(null);
  const [miembrosUnidad, setMiembrosUnidad] = useState<Record<string, string>>({});
  const [borradoresUnidad, setBorradoresUnidad] = useState<Record<string, string>>({});
  const [busquedaUsuario, setBusquedaUsuario] = useState('');
  const [filtroAreaId, setFiltroAreaId] = useState('');
  const [areasAbiertas, setAreasAbiertas] = useState<Record<string, boolean>>({});
  const [esquemaAbierto, setEsquemaAbierto] = useState<Record<string, boolean>>({});
  const [bloquearResetLineaBase, setBloquearResetLineaBase] = useState<boolean>(
    () => getParametrosCronograma().bloquearResetLineaBase
  );

  const toggleProteccionLineaBase = (checked: boolean) => {
    setBloquearResetLineaBase(checked);
    const actual = getParametrosCronograma();
    saveParametrosCronograma({ ...actual, bloquearResetLineaBase: checked });
  };
  const [unidadResponsableId, setUnidadResponsableId] = useState<string | null>(null);
  const sedePrincipalIdRef = useRef<string | null>(null);
  const areaIdsSetRef = useRef<Set<string>>(new Set());
  const [tenantCountry, setTenantCountry] = useState<string>('Perú');
  const reglaDocumentoPais = useMemo(() => {
    const match = (PAISES as Array<{ nombre: string; dial?: string; minDigitos?: number; maxDigitos?: number; dniLabel?: string; dniDigitos?: number | null }>).find(
      (p) => p.nombre.toLowerCase() === tenantCountry.trim().toLowerCase(),
    );
    const dial = match?.dial || '+51';
    const minDigitos = typeof match?.minDigitos === 'number' ? match.minDigitos : 9;
    const maxDigitos = typeof match?.maxDigitos === 'number' ? match.maxDigitos : 9;
    return {
      dniLabel: match?.dniLabel || 'DNI',
      dniDigitos: typeof match?.dniDigitos === 'number' ? match.dniDigitos : (match ? match.dniDigitos ?? null : 8),
      dial,
      dialDigits: dial.replace(/\D/g, ''),
      minDigitos,
      maxDigitos,
    };
  }, [tenantCountry]);
  const [llaveUserMenuAbierto, setLlaveUserMenuAbierto] = useState(false);
  const [llaveUserFiltro, setLlaveUserFiltro] = useState('');
  const [llaveAreasAbiertas, setLlaveAreasAbiertas] = useState<Record<string, boolean>>({});
  const [guardandoLoteLlave, setGuardandoLoteLlave] = useState(false);
  const inviteInputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const [enviandoInvite, setEnviandoInvite] = useState(false);
  const [aviso, setAviso] = useState<{ tipo: 'ok' | 'pendiente' | 'error'; texto: string } | null>(null);
  const [inviteFeedback, setInviteFeedback] = useState<{ tipo: 'ok' | 'pendiente' | 'error'; texto: string } | null>(null);

  const puedeAdministrar = Boolean(perfil) && capacidades.administrarPermisos;

  const cargar = (usarCache = false) => {
    const tenantId = perfil?.tenantId;
    if (usarCache && tenantId) {
      const cached = PERMISOS_CACHE.get(tenantId);
      if (cached) {
        setEstado({ fase: 'lista', usuarios: cached });
        const iniciales: Record<string, Borrador> = {};
        cached.forEach((u) => {
          iniciales[u.id] = { rol: u.rol ?? 'visor', permisos: [...u.permisos] };
        });
        setBorradores(iniciales);
        return;
      }
    }
    setEstado({ fase: 'cargando' });
    listarUsuariosEmpresa()
      .then((r) => {
        if (r.estado === 'lista') {
          if (tenantId) PERMISOS_CACHE.set(tenantId, r.usuarios);
          setEstado({ fase: 'lista', usuarios: r.usuarios });
          const iniciales: Record<string, Borrador> = {};
          r.usuarios.forEach((u) => {
            iniciales[u.id] = { rol: u.rol ?? 'visor', permisos: [...u.permisos] };
          });
          setBorradores(iniciales);
        } else {
          setEstado({ fase: 'error', mensaje: r.mensaje });
        }
      })
      .catch((e: unknown) => {
        setEstado({ fase: 'error', mensaje: e instanceof Error ? e.message : 'Error desconocido.' });
      });
  };

  useEffect(() => {
    let alive = true;
    if (!puedeAdministrar) return;
    cargar(true);
    if (perfil?.tenantId) {
      Promise.all([
        listarUnidadesParaJerarquia({ tenantId: perfil.tenantId }).catch(() => []),
        supabase
          ? supabase
              .from('gp_areas')
              .select('id, nombre, parent_id, orden, sede_id, metadata')
              .eq('empresa_id', perfil.tenantId)
              .order('orden', { ascending: true })
              .then((res) => (res.data ?? []) as Array<{ id: string; nombre: string; parent_id: string | null; orden: number | null; sede_id: string | null; metadata?: Record<string, unknown> | null }>, () => [])
          : Promise.resolve([]),
        supabase
          ? supabase
              .from('gp_sede_miembros')
              .select('user_id, sede_id, area_id')
              .eq('empresa_id', perfil.tenantId)
              .eq('status', 'active')
              .then((res) => (res.data ?? []) as Array<{ user_id: string | null; sede_id: string; area_id: string | null }>, () => [])
          : Promise.resolve([]),
        supabase
          ? supabase
              .from('gp_config_gestion_proyectos')
              .select('unidad_responsable_id, metadata')
              .eq('empresa_id', perfil.tenantId)
              .maybeSingle()
              .then((res) => {
                const meta = (res.data?.metadata as Record<string, unknown> | null) ?? {};
                const vinculosMap = (meta.vinculo_sede_area && typeof meta.vinculo_sede_area === 'object'
                  ? meta.vinculo_sede_area
                  : {}) as Record<string, string>;
                return {
                  respId: res.data?.unidad_responsable_id ? String(res.data.unidad_responsable_id) : null,
                  replicar: Boolean(meta.replicar_estructura_sedes),
                  sector: typeof meta.sector === 'string' ? meta.sector : null,
                  areaGeneralId: typeof meta.area_sucursales_id === 'string' ? meta.area_sucursales_id : null,
                  vinculosMap,
                };
              }, () => ({ respId: null, replicar: false, sector: null as string | null, areaGeneralId: null as string | null, vinculosMap: {} as Record<string, string> }))
          : Promise.resolve({ respId: null, replicar: false, sector: null as string | null, areaGeneralId: null as string | null, vinculosMap: {} as Record<string, string> }),
        supabase
          ? supabase
              .from('core_tenants')
              .select('country')
              .eq('id', perfil.tenantId)
              .maybeSingle()
              .then((res) => (typeof res.data?.country === 'string' && res.data.country.trim() ? res.data.country.trim() : 'Perú'), () => 'Perú')
          : Promise.resolve('Perú'),
      ]).then(([rows, areasRows, miembros, cfgOrg, paisEmpresa]) => {
        if (!alive) return;
        const { respId, replicar, sector, areaGeneralId, vinculosMap } = cfgOrg;
        setUnidadResponsableId(respId);
        setTenantCountry(paisEmpresa);
        const filaPorId = new Map(rows.map((r) => [r.id, r]));
        const tieneHijos = new Set(rows.map((r) => r.parentUnitId).filter((id): id is string => Boolean(id)));
        const esPrincipalFisica = (u: (typeof rows)[number]): boolean => {
          const tipo = (u.unitType ?? '').toLowerCase();
          return (
            tipo === 'sede_principal' ||
            Boolean((u as { isMain?: boolean }).isMain) ||
            (!u.parentUnitId && /^sede\s+(principal|central)\b/i.test(u.name.trim()))
          );
        };
        const sedePrincipalRow = rows.find(esPrincipalFisica) ?? null;
        sedePrincipalIdRef.current = sedePrincipalRow?.id ?? null;
        areaIdsSetRef.current = new Set(areasRows.map((a) => a.id));

        const haySedePrincipal = Boolean(sedePrincipalRow);
        const haySucursalExplicita = rows.some((u) => (u.unitType ?? '').toLowerCase() === 'sucursal');
        const esSucursalDirecta = (u: (typeof rows)[number]): boolean => {
          const tipo = (u.unitType ?? '').toLowerCase();
          if (tipo === 'sucursal') return true;
          if (!haySucursalExplicita && haySedePrincipal && !u.parentUnitId && !esPrincipalFisica(u)) {
            return tipo !== 'area';
          }
          return false;
        };
        const resolverScope = (u: (typeof rows)[number]): 'principal' | 'externas' => {
          let cur: (typeof rows)[number] | undefined = u;
          const visitados = new Set<string>();
          while (cur && !visitados.has(cur.id)) {
            if (esPrincipalFisica(cur)) return 'principal';
            if (esSucursalDirecta(cur)) return 'externas';
            visitados.add(cur.id);
            cur = cur.parentUnitId ? filaPorId.get(cur.parentUnitId) : undefined;
          }
          return 'principal';
        };

        const areasBaseRows = areasRows.filter((a) => a.sede_id == null);
        const areasPorSede = new Map<string, typeof areasRows>();
        for (const a of areasRows) {
          if (!a.sede_id) continue;
          const lista = areasPorSede.get(a.sede_id);
          if (lista) lista.push(a);
          else areasPorSede.set(a.sede_id, [a]);
        }
        const hayAreasTabla = areasBaseRows.length > 0;
        const sedesExternasRows = rows.filter((u) => resolverScope(u) === 'externas');
        const mapaExternas = calcularNumeracion(aNodosJerarquia(sedesExternasRows));
        const ordenarPorMapa = (m: Map<string, { ruta: string; nivel: number }>) => (aId: string, bId: string): number => {
          const pa = (m.get(aId)?.ruta ?? '9999').split('.').map(Number);
          const pb = (m.get(bId)?.ruta ?? '9999').split('.').map(Number);
          const len = Math.max(pa.length, pb.length);
          for (let i = 0; i < len; i += 1) {
            const va = pa[i] ?? 0;
            const vb = pb[i] ?? 0;
            if (va !== vb) return va - vb;
          }
          return 0;
        };

        const opciones: SelectOption[] = [];

        // 1. Sede principal: usa gp_areas (tabla dedicada) si tiene registros; si no, fallback a rows
        if (hayAreasTabla) {
          const nodosAreas = areasBaseRows.map((a) => ({
            id: a.id,
            parentId: a.parent_id,
            orden: a.orden ?? 0,
            nombre: a.nombre,
          }));
          const mapaAreas = calcularNumeracion(nodosAreas);
          const areasOrdenadas = [...areasBaseRows].sort((a, b) => ordenarPorMapa(mapaAreas)(a.id, b.id));
          for (const a of areasOrdenadas) {
            const info = mapaAreas.get(a.id);
            opciones.push({
              value: a.id,
              label: respId && a.id === respId ? `${a.nombre} · Área responsable` : a.nombre,
              badge: info?.ruta,
              nivel: info?.nivel ?? 1,
              parentValue: a.parent_id,
              scope: 'principal',
            });
          }

          // 2. Sucursales + herencia virtual de gp_areas (sin clonar filas en BD ni consultas extra)
          const externasOrdenadas = [...sedesExternasRows].sort((a, b) => ordenarPorMapa(mapaExternas)(a.id, b.id));
          const sinAreas: string[] = [];
          for (const u of externasOrdenadas) {
            const info = mapaExternas.get(u.id);
            const nivelBase = info?.nivel ?? 1;
            opciones.push({
              value: u.id,
              label: u.name,
              badge: info?.ruta,
              nivel: nivelBase,
              parentValue: u.parentUnitId,
              scope: 'externas',
            });
            const areasSede = areasPorSede.get(u.id) ?? [];
            if (areasSede.length === 0 && !replicar) sinAreas.push(u.name);
            if (areasSede.length > 0) {
              const mapaSede = calcularNumeracion(areasSede.map((a) => ({
                id: a.id,
                parentId: a.parent_id,
                orden: a.orden ?? 0,
                nombre: a.nombre,
              })));
              const ordenadasSede = [...areasSede].sort((a, b) => ordenarPorMapa(mapaSede)(a.id, b.id));
              for (const a of ordenadasSede) {
                const infoA = mapaSede.get(a.id);
                opciones.push({
                  value: `${u.id}::${a.id}`,
                  label: a.nombre,
                  badge: infoA?.ruta,
                  nivel: nivelBase + (infoA?.nivel ?? 1),
                  parentValue: a.parent_id ? `${u.id}::${a.parent_id}` : u.id,
                  scope: 'externas',
                });
              }
            } else if (replicar) {
              const excluidosIds = new Set(
                areasBase
                  .filter((a) => esAreaSoloMatriz(a.metadata))
                  .map((a) => a.id),
              );
              const areasHeredables = areasOrdenadas.filter((a) => !excluidosIds.has(a.id));
              const listaHeredar = areasHeredables.length > 0 ? areasHeredables : areasOrdenadas;
              const rootVirtualId = `${u.id}::raiz-local`;
              opciones.push({
                value: rootVirtualId,
                label: nombreRaizSucursal(sector),
                nivel: nivelBase + 1,
                parentValue: u.id,
                scope: 'externas',
              });
              const offsetNivel = excluidosIds.size > 0 && areasHeredables.length > 0 ? 1 : 0;
              for (const a of listaHeredar) {
                const infoA = mapaAreas.get(a.id);
                const parentEfectivo = a.parent_id && !excluidosIds.has(a.parent_id) ? a.parent_id : null;
                opciones.push({
                  value: `${u.id}::${a.id}`,
                  label: a.nombre,
                  badge: infoA?.ruta,
                  nivel: nivelBase + 1 + Math.max(1, (infoA?.nivel ?? 1) - offsetNivel),
                  parentValue: parentEfectivo ? `${u.id}::${parentEfectivo}` : rootVirtualId,
                  scope: 'externas',
                });
              }
            }
          }
          setSedesSinAreas(sinAreas);
        } else {
          setSedesSinAreas([]);
          const hayAreasEnPrincipal = rows.some((u) => resolverScope(u) === 'principal' && !esPrincipalFisica(u));
          const rowsVisibles = hayAreasEnPrincipal
            ? rows.filter((u) => !(esPrincipalFisica(u) && !tieneHijos.has(u.id)))
            : rows;
          const mapa = calcularNumeracion(aNodosJerarquia(rowsVisibles));
          const ordenadas = [...rowsVisibles].sort((a, b) => ordenarPorMapa(mapa)(a.id, b.id));
          for (const u of ordenadas) {
            const info = mapa.get(u.id);
            opciones.push({
              value: u.id,
              label: respId && u.id === respId ? `${u.name} · Área responsable` : u.name,
              badge: info?.ruta,
              nivel: info?.nivel ?? 1,
              parentValue: u.parentUnitId,
              scope: resolverScope(u),
            });
          }
        }
        setUnidadesArea(opciones);

        const mapaMiembros: Record<string, string> = {};
        for (const m of miembros) {
          if (!m.user_id || !m.sede_id) continue;
          if (m.area_id) {
            mapaMiembros[m.user_id] = m.sede_id === sedePrincipalRow?.id ? m.area_id : `${m.sede_id}::${m.area_id}`;
          } else {
            mapaMiembros[m.user_id] = m.sede_id;
          }
        }
        setMiembrosUnidad(mapaMiembros);
      });
    }
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [puedeAdministrar, perfil?.tenantId]);

  useEffect(() => {
    if (!aviso) return;
    const t = window.setTimeout(() => setAviso(null), 4000);
    return () => window.clearTimeout(t);
  }, [aviso]);

  useEffect(() => {
    if (!llavesMenuAbiertoId && !llaveUserMenuAbierto) return;
    const onDoc = (ev: MouseEvent) => {
      const target = ev.target as HTMLElement | null;
      if (llavesMenuAbiertoId && !target?.closest('[data-llaves-menu="true"]')) {
        setLlavesMenuAbiertoId(null);
      }
      if (llaveUserMenuAbierto && !target?.closest('[data-llave-user-menu="true"]')) {
        setLlaveUserMenuAbierto(false);
      }
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [llavesMenuAbiertoId, llaveUserMenuAbierto]);

  const gruposPorArea = useMemo(() => {
    const usuarios = estado.fase === 'lista' ? estado.usuarios : [];
    const q = busquedaUsuario.trim().toLowerCase();
    const filtrados = usuarios.filter((u) => {
      if ((u.rol ?? 'visor') === 'admin') return false;
      if (filtroAreaId === '__SIN_AREA__' && miembrosUnidad[u.id]) return false;
      if (filtroAreaId !== '' && filtroAreaId !== '__SIN_AREA__' && miembrosUnidad[u.id] !== filtroAreaId) return false;
      if (!q) return true;
      return (u.nombre ?? '').toLowerCase().includes(q) || (u.email ?? '').toLowerCase().includes(q);
    });

    const porUnidad = new Map<string, UsuarioEmpresa[]>();
    for (const u of filtrados) {
      const key = miembrosUnidad[u.id] || '__SIN_AREA__';
      const arr = porUnidad.get(key) ?? [];
      arr.push(u);
      porUnidad.set(key, arr);
    }

    const resultado: Array<{ key: string; badge?: string | undefined; label: string; usuarios: UsuarioEmpresa[] }> = [];
    for (const area of unidadesArea) {
      const lista = porUnidad.get(area.value);
      if (lista && lista.length > 0) {
        resultado.push({ key: area.value, badge: area.badge, label: area.label, usuarios: lista });
        porUnidad.delete(area.value);
      }
    }
    const sinArea = porUnidad.get('__SIN_AREA__');
    if (sinArea && sinArea.length > 0) {
      resultado.push({ key: '__SIN_AREA__', label: 'Sin área asignada', usuarios: sinArea });
      porUnidad.delete('__SIN_AREA__');
    }
    for (const [k, lista] of porUnidad.entries()) {
      if (lista.length > 0) {
        resultado.push({ key: k, label: 'Área no listada', usuarios: lista });
      }
    }
    return resultado;
  }, [estado, busquedaUsuario, filtroAreaId, miembrosUnidad, unidadesArea]);

  if (!perfil) {
    return (
      <div style={estiloPanel}>
        <Aviso
          icono={<ShieldCheck size={18} />}
          titulo="Permisos con identidad real"
          texto="Los permisos se administran con la sesión de Qaway Hub. Inicia sesión (o recarga dentro del Hub) para ver este panel."
        />
      </div>
    );
  }

  if (!puedeAdministrar) {
    return (
      <div style={estiloPanel}>
        <Aviso
          icono={<ShieldCheck size={18} />}
          titulo="Solo el admin de la empresa"
          texto="Tu rol puede consultar este panel pero no curar permisos. Solicita cambios al admin de tu empresa."
        />
      </div>
    );
  }

  if (estado.fase === 'cargando') {
    return <div style={estiloPanel}><p style={estiloTexto}>Cargando directorio de la empresa…</p></div>;
  }

  if (estado.fase === 'error') {
    return (
      <div style={estiloPanel}>
        <Aviso icono={<ShieldCheck size={18} />} titulo="No disponible" texto={estado.mensaje} />
        <button type="button" style={estiloBotonSecundario} onClick={() => cargar()}>Reintentar</button>
      </div>
    );
  }

  const guardar = async (u: UsuarioEmpresa) => {
    const borrador = borradores[u.id];
    if (!borrador || !perfil.tenantId) return;
    const areaActual = miembrosUnidad[u.id] ?? '';
    const nuevaArea = borradoresUnidad[u.id] ?? areaActual;
    const cambioArea = nuevaArea !== areaActual;

    setGuardandoId(u.id);
    setAviso(null);
    const r = await guardarRolGp({
      userId: u.id,
      tenantId: perfil.tenantId,
      rol: borrador.rol,
      permisos: borrador.permisos,
    });
    if (!r.ok) {
      setGuardandoId(null);
      setAviso({ tipo: 'error', texto: r.mensaje });
      return;
    }

    if (cambioArea && supabase) {
      const { error: delErr } = await supabase
        .from('gp_sede_miembros')
        .delete()
        .eq('empresa_id', perfil.tenantId)
        .eq('user_id', u.id);
      if (delErr) {
        setGuardandoId(null);
        setAviso({ tipo: 'error', texto: `Rol guardado, pero no se pudo actualizar el área: ${delErr.message}` });
        return;
      }
      if (nuevaArea) {
        const [sedeIdReal, rawAreaIdReal] = nuevaArea.includes('::')
          ? nuevaArea.split('::')
          : areaIdsSetRef.current.has(nuevaArea)
            ? [sedePrincipalIdRef.current ?? nuevaArea, nuevaArea]
            : [nuevaArea || null, null];
        const areaIdReal = rawAreaIdReal === 'raiz-local' ? null : rawAreaIdReal;
        const { error: insErr } = await supabase
          .from('gp_sede_miembros')
          .insert({
            empresa_id: perfil.tenantId,
            sede_id: sedeIdReal,
            area_id: areaIdReal,
            user_id: u.id,
            is_primary: true,
            status: 'active',
          });
        if (insErr) {
          setGuardandoId(null);
          setAviso({ tipo: 'error', texto: `Rol guardado, pero no se pudo asignar el área: ${insErr.message}` });
          return;
        }
      }
      setBorradoresUnidad((prev) => {
        const next = { ...prev };
        delete next[u.id];
        return next;
      });
    }

    setGuardandoId(null);
    setAviso({ tipo: 'ok', texto: `Permisos y área de "${u.nombre ?? u.email ?? u.id}" guardados.` });
    cargar();
  };

  const agregarFilaInvite = (rolBase: 'editor' | 'viewer' | 'guest', unidadBase?: string) => {
    const nuevaId = `fila-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
    setInviteFilas((prev) => [
      ...prev,
      { id: nuevaId, nombre: '', apellido: '', email: '', telefono: '', clave: '', rol: rolBase, unidadId: unidadBase ?? inviteUnidadLote },
    ]);
    requestAnimationFrame(() => inviteInputRefs.current[nuevaId]?.focus());
  };

  const resolverEnlaceCorreo = (email: string): string => {
    const dom = email.split('@')[1]?.toLowerCase() ?? '';
    if (dom === 'gmail.com' || dom === 'googlemail.com') return 'https://mail.google.com';
    if (dom.startsWith('outlook.') || dom.startsWith('hotmail.') || dom.startsWith('live.')) return 'https://outlook.live.com';
    return `${window.location.origin}/login?redirect=${encodeURIComponent('/hub/gestor_proyectos')}`;
  };

  const armarMensajeAcceso = (cred: { tipo: 'directo' | 'correo' | 'vinculado'; nombre: string; email: string; password: string }) => {
    const saludo = cred.nombre ? `Hola ${cred.nombre},` : 'Hola,';
    if (cred.tipo === 'correo') {
      const correoUrl = resolverEnlaceCorreo(cred.email);
      return `${saludo} te enviamos una invitación al Gestor de Proyectos al correo ${cred.email}.\n\nRevisa tu bandeja de entrada (o spam) aquí: ${correoUrl}`;
    }
    const link = `${window.location.origin}/login?redirect=${encodeURIComponent('/hub/gestor_proyectos')}`;
    if (cred.tipo === 'vinculado') {
      return `${saludo} ya fuiste vinculado a esta empresa en Qaway Hub (Gestor de Proyectos).\n\nIngresa aquí: ${link}\nUsuario: ${cred.email}\nUsa tu contraseña actual de Qaway y selecciona esta empresa en tu menú superior.`;
    }
    return `${saludo} ya tienes acceso al Gestor de Proyectos.\n\nIngresa aquí: ${link}\nUsuario: ${cred.email}\nClave provisional: ${cred.password}\n\nPor seguridad, el sistema te pedirá cambiar la clave en tu primer ingreso.`;
  };

  const normalizarTelefonoWa = (tel: string): string => {
    const digits = tel.replace(/\D/g, '');
    const { dialDigits, minDigitos, maxDigitos } = reglaDocumentoPais;
    if (digits.length >= minDigitos && digits.length <= maxDigitos && !digits.startsWith(dialDigits)) {
      return `${dialDigits}${digits}`;
    }
    return digits;
  };

  const enviarInvitacion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !perfil.tenantId) return;

    const items = inviteModo === 'uno'
      ? (inviteEmail.trim()
          ? [{ nombre: inviteNombre.trim(), apellido: inviteApellido.trim(), email: inviteEmail.trim(), telefono: inviteTelefono.trim(), clave: inviteClave.trim(), rol: inviteRol, unidadId: inviteUnidadId }]
          : [])
      : inviteFilas
          .map((f) => ({ nombre: f.nombre.trim(), apellido: f.apellido.trim(), email: f.email.trim(), telefono: f.telefono.trim(), clave: f.clave.trim(), rol: f.rol, unidadId: f.unidadId }))
          .filter((f) => f.email.length > 0);

    if (items.length === 0) {
      const msg = 'Ingresa al menos un correo electrónico válido.';
      setAviso({ tipo: 'error', texto: msg });
      setInviteFeedback({ tipo: 'error', texto: msg });
      return;
    }
    const invalidos = items.filter((c) => !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(c.email));
    if (invalidos[0]) {
      const msg = `Correo no válido: ${invalidos[0].email}`;
      setAviso({ tipo: 'error', texto: msg });
      setInviteFeedback({ tipo: 'error', texto: msg });
      return;
    }

    const incompleto = items.find((c) => !c.nombre || !c.apellido || !c.telefono || !c.unidadId);
    if (incompleto) {
      const msg = `Completa Nombre, Apellido, Teléfono y Área / Unidad para "${incompleto.email}". Todos los campos son obligatorios.`;
      setAviso({ tipo: 'error', texto: msg });
      setInviteFeedback({ tipo: 'error', texto: msg });
      return;
    }

    const { minDigitos, maxDigitos, dial } = reglaDocumentoPais;
    const telInvalido = items.find((c) => {
      const digits = c.telefono.replace(/\D/g, '');
      return digits.length < minDigitos || digits.length > maxDigitos;
    });
    if (telInvalido) {
      const rango = minDigitos === maxDigitos ? `${maxDigitos} dígitos` : `${minDigitos} a ${maxDigitos} dígitos`;
      const msg = `Teléfono WhatsApp inválido para "${telInvalido.email}": debe tener ${rango} (${tenantCountry} ${dial}).`;
      setAviso({ tipo: 'error', texto: msg });
      setInviteFeedback({ tipo: 'error', texto: msg });
      return;
    }

    if (metodoAlta === 'directo') {
      const { dniLabel, dniDigitos } = reglaDocumentoPais;
      const claveInvalida = items.find((c) => {
        if (!c.clave || !/^\d+$/.test(c.clave)) return true;
        return dniDigitos !== null ? c.clave.length !== dniDigitos : c.clave.length < 8;
      });
      if (claveInvalida) {
        const requisito = dniDigitos !== null
          ? `exactamente ${dniDigitos} dígitos numéricos (${dniLabel} de ${tenantCountry})`
          : `al menos 8 dígitos numéricos (${dniLabel})`;
        const msg = `La clave provisional para "${claveInvalida.email}" es obligatoria y debe tener ${requisito}.`;
        setAviso({ tipo: 'error', texto: msg });
        setInviteFeedback({ tipo: 'error', texto: msg });
        return;
      }
    }

    const correosExistentes = new Set(
      estado.fase === 'lista'
        ? estado.usuarios.map((u) => (u.email ?? '').trim().toLowerCase()).filter(Boolean)
        : [],
    );
    const yaEnEmpresa = items.find((c) => correosExistentes.has(c.email.toLowerCase()));
    if (yaEnEmpresa) {
      const msg = `El correo "${yaEnEmpresa.email}" ya pertenece a esta empresa (correo duplicado).`;
      setAviso({ tipo: 'error', texto: msg });
      setInviteFeedback({ tipo: 'error', texto: msg });
      return;
    }

    const vistosLote = new Set<string>();
    for (const c of items) {
      const key = c.email.toLowerCase();
      if (vistosLote.has(key)) {
        const msg = `Correo duplicado en el lote: ${c.email}`;
        setAviso({ tipo: 'error', texto: msg });
        setInviteFeedback({ tipo: 'error', texto: msg });
        return;
      }
      vistosLote.add(key);
    }

    setEnviandoInvite(true);
    setAviso(null);
    setInviteFeedback(null);
    let enviadas = 0;
    let existentes = 0;
    let otrosTenants = 0;
    const correosOtroTenant: string[] = [];
    let errores = 0;
    let ultimoError = '';
    const nuevasCreds: Array<{ tipo: 'directo' | 'correo' | 'vinculado'; nombre: string; email: string; telefono: string; password: string; enviado?: boolean }> = [];

    try {
      for (const item of items) {
        const [sedeIdReal, rawAreaIdReal] = item.unidadId.includes('::')
          ? item.unidadId.split('::')
          : areaIdsSetRef.current.has(item.unidadId)
            ? [sedePrincipalIdRef.current ?? item.unidadId, item.unidadId]
            : [item.unidadId || null, null];
        const areaIdReal = rawAreaIdReal === 'raiz-local' ? null : rawAreaIdReal;

        if (metodoAlta === 'correo') {
          const { data, error: invokeError } = await supabase.functions.invoke('invite-user', {
            body: {
              email: item.email,
              tenant_id: perfil.tenantId,
              role: item.rol,
              app_slugs: [APP_SLUG],
              sede_id: sedeIdReal,
              area_id: areaIdReal,
              full_name: item.nombre || null,
              last_name: item.apellido || null,
            },
          });
          if (invokeError && !data?.error && !data?.status) {
            errores += 1;
            ultimoError = 'No se pudo enviar la invitación.';
          } else if (data?.status === 'belongs_to_other_tenant') {
            otrosTenants += 1;
            correosOtroTenant.push(item.email);
            ultimoError = String(
              data.error || 'Este correo ya está registrado en otra empresa de Qaway Hub. Por seguridad, solicita que use otro correo.',
            );
          } else if (data?.status === 'existing_account' || data?.status === 'already_member') {
            existentes += 1;
          } else if (data?.error) {
            errores += 1;
            ultimoError = String(data.error);
          } else {
            enviadas += 1;
            nuevasCreds.push({
              tipo: 'correo',
              nombre: [item.nombre, item.apellido].filter(Boolean).join(' '),
              email: item.email,
              telefono: item.telefono,
              password: '',
              enviado: false,
            });
          }
        } else {
          const { data, error: invokeError } = await supabase.functions.invoke('admin-provision-user', {
            body: {
              action: 'create',
              email: item.email,
              tenant_id: perfil.tenantId,
              role: item.rol,
              app_slugs: [APP_SLUG],
              sede_id: sedeIdReal,
              area_id: areaIdReal,
              full_name: item.nombre || null,
              last_name: item.apellido || null,
              phone: item.telefono || null,
              ...(item.clave ? { password: item.clave } : {}),
            },
          });
          if (invokeError && !data?.error && !data?.status) {
            errores += 1;
            ultimoError = 'No se pudo crear la cuenta.';
          } else if (data?.status === 'belongs_to_other_tenant') {
            otrosTenants += 1;
            correosOtroTenant.push(item.email);
            ultimoError = String(
              data.error || 'Este correo ya está registrado en otra empresa de Qaway Hub. Por seguridad, solicita que use otro correo.',
            );
          } else if (data?.status === 'already_exists' || data?.status === 'already_member') {
            existentes += 1;
          } else if (data?.error) {
            errores += 1;
            ultimoError = String(data.error);
          } else if (data?.status === 'member_added') {
            enviadas += 1;
            nuevasCreds.push({
              tipo: 'vinculado',
              nombre: [item.nombre, item.apellido].filter(Boolean).join(' '),
              email: data.email || item.email,
              telefono: item.telefono,
              password: '',
              enviado: false,
            });
          } else if (data?.provisional_password) {
            enviadas += 1;
            nuevasCreds.push({
              tipo: 'directo',
              nombre: [item.nombre, item.apellido].filter(Boolean).join(' '),
              email: data.email || item.email,
              telefono: item.telefono,
              password: String(data.provisional_password),
              enviado: false,
            });
          }
        }
      }

      if (nuevasCreds.length > 0) {
        setCredencialesCreadas((prev) => [...nuevasCreds, ...prev]);
      }

      if (items.length === 1) {
        if (enviadas === 1) {
          setInviteNombre('');
          setInviteApellido('');
          setInviteEmail('');
          setInviteTelefono('');
          setInviteClave('');
          setInviteUnidadId('');
          setInviteUnidadLote('');
          setInviteFilas([{ id: `fila-${Date.now()}`, nombre: '', apellido: '', email: '', telefono: '', clave: '', rol: 'viewer', unidadId: '' }]);
          setInvitarAbierto(false);
          const primerEmail = items[0]?.email ?? '';
          const fueVinculado = nuevasCreds.some((c) => c.email === primerEmail && c.tipo === 'vinculado');
          const okMsg = metodoAlta === 'correo'
            ? `Invitación enviada a "${primerEmail}". Queda en espera de su ingreso desde el correo.`
            : fueVinculado
              ? `Invitación registrada para "${primerEmail}". Avísale para que confirme su incorporación.`
              : `Acceso generado para "${primerEmail}". Comparte sus credenciales para activar su acceso.`;
          setAviso({ tipo: 'pendiente', texto: okMsg });
          setInviteFeedback({ tipo: 'pendiente', texto: okMsg });
          cargar();
        } else if (otrosTenants === 1) {
          const errMsg = `No se puede agregar a "${items[0]?.email ?? ''}": este correo ya está registrado en otra empresa de Qaway Hub. Pídele que use otro correo.`;
          setAviso({ tipo: 'error', texto: errMsg });
          setInviteFeedback({ tipo: 'error', texto: errMsg });
        } else if (existentes === 1) {
          const errMsg = `El correo "${items[0]?.email ?? ''}" ya forma parte de esta empresa.`;
          setAviso({ tipo: 'error', texto: errMsg });
          setInviteFeedback({ tipo: 'error', texto: errMsg });
        } else {
          const errMsg = ultimoError || 'No se pudo completar el alta.';
          setAviso({ tipo: 'error', texto: errMsg });
          setInviteFeedback({ tipo: 'error', texto: errMsg });
        }
        return;
      }

      if (enviadas > 0) {
        setInviteUnidadLote('');
        setInviteFilas([{ id: `fila-${Date.now()}`, nombre: '', apellido: '', email: '', telefono: '', clave: '', rol: 'editor', unidadId: '' }]);
        setInvitarAbierto(false);
        cargar();
      }
      const loteTipo = (errores > 0 || otrosTenants > 0) && enviadas === 0 ? 'error' : 'ok';
      const loteMsg = [
        enviadas > 0 ? `${enviadas} ${metodoAlta === 'correo' ? 'invitaciones enviadas' : 'accesos directos creados'}` : '',
        existentes > 0 ? `${existentes} ya en esta empresa` : '',
        otrosTenants > 0 ? `${otrosTenants} bloqueados por pertenecer a otra empresa (${correosOtroTenant.join(', ')})` : '',
        errores > 0 ? `${errores} con error${ultimoError ? ` (${ultimoError})` : ''}` : '',
      ].filter(Boolean).join(' · ') || 'Sin cambios.';
      setAviso({ tipo: loteTipo, texto: loteMsg });
      setInviteFeedback({ tipo: loteTipo, texto: loteMsg });
    } finally {
      setEnviandoInvite(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap', borderBottom: '1px solid #e2e8f0' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          {([
            { id: 'registrar', label: 'Registrar integrante', icon: <UserPlus size={15} /> },
            { id: 'llaves', label: 'Roles y permisos', icon: <Layers size={15} /> },
            { id: 'usuarios', label: 'Equipo y accesos', icon: <Users size={15} /> },
          ] as const).map((tab) => {
            const active = subTabPermisos === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSubTabPermisos(tab.id)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '7px',
                  padding: '10px 16px',
                  border: 'none',
                  borderBottom: active ? '2px solid #2563eb' : '2px solid transparent',
                  background: 'transparent',
                  color: active ? '#2563eb' : '#64748b',
                  fontSize: '13.5px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  marginBottom: '-1px',
                }}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

    {subTabPermisos === 'registrar' && (
            <form
              onSubmit={enviarInvitacion}
              style={{
                ...estiloPanel,
                width: '100%',
                boxSizing: 'border-box',
                display: 'flex',
                flexDirection: 'column',
                gap: '16px',
              }}
            >
              {/* Cabecera */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', paddingBottom: '12px', borderBottom: '1px solid #f1f5f9' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: '#eff6ff', color: '#2563eb', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    {metodoAlta === 'correo' ? <Mail size={18} /> : <KeyRound size={18} />}
                  </div>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: '#0f172a' }}>
                      {metodoAlta === 'correo' ? 'Invitar integrante(s) por correo' : 'Alta directa con clave provisional'}
                    </h3>
                    <p style={{ margin: '2px 0 0', fontSize: '12.5px', color: '#64748b' }}>
                      {metodoAlta === 'correo'
                        ? 'Se enviará enlace de invitación por correo vinculado a tu empresa.'
                        : 'Crea la cuenta al instante con enlace de acceso, clave provisional y cambio obligatorio al entrar.'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Cápsula Forma de acceso (estilo tarjetas en fila sin saltos) */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', padding: '14px 16px', borderRadius: '10px', background: '#ffffff', border: '1px solid #e2e8f0' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                  <span style={{ fontSize: '13.5px', fontWeight: 700, color: '#0f172a' }}>Forma de acceso</span>
                  <span style={{ fontSize: '12.5px', color: '#64748b' }}>Define el método de alta y si es individual o por lote.</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'stretch', gap: '14px', flexWrap: 'wrap' }}>
                  <div style={{ flex: '1 1 340px', padding: '10px 12px', borderRadius: '10px', background: '#f8fafc', border: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: 700, color: '#1d4ed8' }}>
                      <KeyRound size={13} />
                      <span>Método de alta</span>
                    </span>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(150px, 1fr))', gap: '8px' }}>
                      {([
                        { id: 'directo', label: 'Invitación directa', icon: <KeyRound size={15} />, active: metodoAlta === 'directo', onClick: () => setMetodoAlta('directo') },
                        { id: 'correo', label: 'Invitación por correo', icon: <Mail size={15} />, active: metodoAlta === 'correo', onClick: () => setMetodoAlta('correo') },
                      ] as const).map((btn) => (
                        <button
                          key={btn.id}
                          type="button"
                          onClick={btn.onClick}
                          style={{
                            height: '40px',
                            padding: '0 14px',
                            boxSizing: 'border-box',
                            borderRadius: '9px',
                            border: btn.active ? '1.5px solid #3b82f6' : '1.5px solid #e2e8f0',
                            background: btn.active ? '#eff6ff' : '#ffffff',
                            color: btn.active ? '#1d4ed8' : '#334155',
                            fontSize: '13px',
                            fontWeight: 600,
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '8px',
                            whiteSpace: 'nowrap',
                            cursor: 'pointer',
                            transition: 'border-color 0.15s ease, background-color 0.15s ease, color 0.15s ease',
                          }}
                        >
                          {btn.icon}
                          <span>{btn.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                  <div style={{ width: '1px', background: '#e2e8f0', flexShrink: 0, alignSelf: 'stretch' }} />
                  <div style={{ flex: '1 1 310px', padding: '10px 12px', borderRadius: '10px', background: '#f8fafc', border: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: 700, color: '#6d28d9' }}>
                      <Users size={13} />
                      <span>Alcance de registro</span>
                    </span>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(140px, 1fr))', gap: '8px' }}>
                      {([
                        { id: 'uno', label: 'Un usuario', icon: <UserPlus size={15} />, active: inviteModo === 'uno', onClick: () => setInviteModo('uno') },
                        { id: 'varios', label: 'Varios usuarios', icon: <Users size={15} />, active: inviteModo === 'varios', onClick: () => setInviteModo('varios') },
                      ] as const).map((btn) => (
                        <button
                          key={btn.id}
                          type="button"
                          onClick={btn.onClick}
                          style={{
                            height: '40px',
                            padding: '0 14px',
                            boxSizing: 'border-box',
                            borderRadius: '9px',
                            border: btn.active ? '1.5px solid #3b82f6' : '1.5px solid #e2e8f0',
                            background: btn.active ? '#eff6ff' : '#ffffff',
                            color: btn.active ? '#1d4ed8' : '#334155',
                            fontSize: '13px',
                            fontWeight: 600,
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '8px',
                            whiteSpace: 'nowrap',
                            cursor: 'pointer',
                            transition: 'border-color 0.15s ease, background-color 0.15s ease, color 0.15s ease',
                          }}
                        >
                          {btn.icon}
                          <span>{btn.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            {inviteModo === 'uno' ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '10px' }}>
                  <label style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '12px', color: '#475569', fontWeight: 600 }}>
                    Nombre
                    <input
                      type="text"
                      required
                      value={inviteNombre}
                      onChange={(e) => setInviteNombre(e.target.value)}
                      placeholder="Ej. Ana"
                      style={{ height: '38px', padding: '0 12px', boxSizing: 'border-box', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#ffffff', fontSize: '13.5px', color: '#0f172a', fontWeight: 400 }}
                    />
                  </label>
                  <label style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '12px', color: '#475569', fontWeight: 600 }}>
                    Apellido
                    <input
                      type="text"
                      required
                      value={inviteApellido}
                      onChange={(e) => setInviteApellido(e.target.value)}
                      placeholder="Ej. Torres"
                      style={{ height: '38px', padding: '0 12px', boxSizing: 'border-box', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#ffffff', fontSize: '13.5px', color: '#0f172a', fontWeight: 400 }}
                    />
                  </label>
                  <label style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '12px', color: '#475569', fontWeight: 600 }}>
                    Correo electrónico
                    <input
                      type="email"
                      required
                      value={inviteEmail}
                      onChange={(e) => setInviteEmail(e.target.value)}
                      placeholder="nombre@empresa.com"
                      style={{ height: '38px', padding: '0 12px', boxSizing: 'border-box', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#ffffff', fontSize: '13.5px', color: '#0f172a', fontWeight: 400 }}
                    />
                  </label>
                  <label style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '12px', color: '#475569', fontWeight: 600 }}>
                    Teléfono (WhatsApp)
                    <div style={{ display: 'flex', alignItems: 'center', height: '38px', boxSizing: 'border-box', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#ffffff', overflow: 'hidden' }}>
                      <span style={{ padding: '0 10px', height: '100%', display: 'inline-flex', alignItems: 'center', background: '#f8fafc', borderRight: '1px solid #e2e8f0', fontSize: '12.5px', fontWeight: 600, color: '#475569', userSelect: 'none' }}>
                        {reglaDocumentoPais.dial}
                      </span>
                      <input
                        type="tel"
                        inputMode="numeric"
                        required
                        maxLength={reglaDocumentoPais.maxDigitos}
                        value={inviteTelefono}
                        onChange={(e) => setInviteTelefono(e.target.value.replace(/\D/g, '').slice(0, reglaDocumentoPais.maxDigitos))}
                        placeholder={`Ej. ${'9'.repeat(Math.min(reglaDocumentoPais.maxDigitos, 9))}`}
                        style={{ flex: 1, minWidth: 0, height: '100%', padding: '0 10px', border: 'none', outline: 'none', background: 'transparent', fontSize: '13.5px', color: '#0f172a', fontWeight: 400 }}
                      />
                    </div>
                  </label>
                </div>
                <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'flex-end' }}>
                  <div style={{ flex: '1.3 1 210px', display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '12px', color: '#475569', fontWeight: 600 }}>
                    <span>Área / Unidad</span>
                    <SelectEstilizado
                      value={inviteUnidadId}
                      placeholder="Selecciona área / unidad"
                      options={unidadesArea}
                      searchable
                      onChange={(val) => setInviteUnidadId(val)}
                    />
                  </div>
                  <div style={{ flex: '1.2 1 200px', display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '12px', color: '#475569', fontWeight: 600 }}>
                    <span>Rol inicial</span>
                    <SelectEstilizado
                      value={inviteRol}
                      options={[
                        { value: 'editor', label: 'Editor (opera y registra)' },
                        { value: 'viewer', label: 'Visor (solo lectura)' },
                        { value: 'guest', label: 'Invitado (consulta limitada)' },
                      ]}
                      onChange={(val) => setInviteRol(val as 'editor' | 'viewer' | 'guest')}
                    />
                    <span style={{ fontSize: '11px', fontWeight: 400, color: '#64748b' }}>
                      Nace sin llaves. Se asignan después en la lista de usuarios.
                    </span>
                  </div>
                  {metodoAlta === 'directo' && (
                    <label style={{ flex: '1 1 180px', display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '12px', color: '#475569', fontWeight: 600 }}>
                      {`Clave provisional (${reglaDocumentoPais.dniLabel})`}
                      <input
                        type="text"
                        required
                        inputMode="numeric"
                        maxLength={reglaDocumentoPais.dniDigitos ?? 18}
                        value={inviteClave}
                        onChange={(e) => setInviteClave(e.target.value.replace(/\D/g, ''))}
                        placeholder={`${reglaDocumentoPais.dniLabel} (${reglaDocumentoPais.dniDigitos ?? '8+'} dígitos)`}
                        style={{ height: '38px', padding: '0 12px', boxSizing: 'border-box', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#ffffff', fontSize: '13.5px', color: '#0f172a', fontWeight: 400 }}
                      />
                    </label>
                  )}
                  <button
                    type="submit"
                    disabled={enviandoInvite}
                    style={{ ...estiloBotonPrimario, height: '38px', padding: '0 16px', boxSizing: 'border-box', borderRadius: '8px', fontSize: '13.5px', whiteSpace: 'nowrap', flexShrink: 0, opacity: enviandoInvite ? 0.65 : 1 }}
                  >
                    {metodoAlta === 'correo' ? <Send size={13} /> : <KeyRound size={13} />}
                    <span>
                      {enviandoInvite
                        ? 'Procesando…'
                        : metodoAlta === 'correo'
                          ? 'Enviar invitación'
                          : 'Crear acceso directo'}
                    </span>
                  </button>
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '10px', padding: '10px 12px', borderRadius: '10px', background: '#f8fafc', border: '1px solid #e2e8f0' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <span style={{ fontSize: '12px', color: '#475569', fontWeight: 600 }}>Área por defecto para el lote</span>
                    <SelectEstilizado
                      value={inviteUnidadLote}
                      placeholder="Aplicar área a todo el lote"
                      options={unidadesArea}
                      searchable
                      onChange={(val) => {
                        setInviteUnidadLote(val);
                        setInviteFilas((prev) => prev.map((f) => ({ ...f, unidadId: val })));
                      }}
                    />
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <span style={{ fontSize: '12px', color: '#475569', fontWeight: 600 }}>Rol por defecto para el lote</span>
                    <SelectEstilizado
                      value={inviteRolLote}
                      options={[
                        { value: 'editor', label: 'Editor (opera y registra)' },
                        { value: 'viewer', label: 'Visor (solo lectura)' },
                        { value: 'guest', label: 'Invitado (consulta limitada)' },
                      ]}
                      onChange={(val) => {
                        const r = val as 'editor' | 'viewer' | 'guest';
                        setInviteRolLote(r);
                        setInviteFilas((prev) => prev.map((f) => ({ ...f, rol: r })));
                      }}
                    />
                  </div>
                </div>

                {pegarLoteAbierto && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', padding: '12px', borderRadius: '10px', background: '#eff6ff', border: '1px solid #bfdbfe' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                      <span style={{ fontSize: '12.5px', fontWeight: 600, color: '#1e3a8a' }}>
                        Pega filas desde Excel, Google Sheets o CSV
                      </span>
                      <button
                        type="button"
                        onClick={() => setPegarLoteAbierto(false)}
                        style={{ border: 'none', background: 'transparent', color: '#475569', cursor: 'pointer', fontSize: '12px', fontWeight: 600 }}
                      >
                        Cerrar
                      </button>
                    </div>
                    <span style={{ fontSize: '12px', color: '#475569' }}>
                      Columnas por línea (separadas por tabulador, coma o punto y coma):{' '}
                      <code>Nombre, Apellido, Correo, Teléfono{metodoAlta === 'directo' ? `, ${reglaDocumentoPais.dniLabel}` : ''}</code>
                    </span>
                    <textarea
                      rows={4}
                      value={textoPegadoLote}
                      onChange={(e) => setTextoPegadoLote(e.target.value)}
                      placeholder={`Ana\tTorres\tana@empresa.com\t999888777${metodoAlta === 'directo' ? '\t12345678' : ''}\nLuis\tPerez\tluis@empresa.com\t988777666${metodoAlta === 'directo' ? '\t87654321' : ''}`}
                      style={{ width: '100%', boxSizing: 'border-box', padding: '8px 10px', borderRadius: '8px', border: '1px solid #93c5fd', background: '#ffffff', fontSize: '12.5px', color: '#0f172a', fontFamily: 'inherit', resize: 'vertical' }}
                    />
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                      <button
                        type="button"
                        onClick={() => {
                          const lineas = textoPegadoLote
                            .split(/\r?\n/)
                            .map((l) => l.trim())
                            .filter(Boolean);
                          if (lineas.length === 0) return;
                          const nuevas = lineas.map((linea, i) => {
                            const sep = linea.includes('\t') ? '\t' : linea.includes(';') ? ';' : ',';
                            const cols = linea.split(sep).map((c) => c.trim());
                            return {
                              id: `fila-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 5)}`,
                              nombre: cols[0] ?? '',
                              apellido: cols[1] ?? '',
                              email: cols[2] ?? '',
                              telefono: cols[3] ?? '',
                              clave: (cols[4] ?? '').replace(/\D/g, ''),
                              rol: inviteRolLote,
                              unidadId: inviteUnidadLote,
                            };
                          });
                          setInviteFilas((prev) => {
                            const vacias = prev.every((f) => !f.nombre && !f.apellido && !f.email);
                            return vacias ? nuevas : [...prev, ...nuevas];
                          });
                          setTextoPegadoLote('');
                          setPegarLoteAbierto(false);
                        }}
                        style={{ padding: '6px 14px', borderRadius: '7px', border: 'none', background: '#2563eb', color: '#ffffff', fontSize: '12.5px', fontWeight: 600, cursor: 'pointer' }}
                      >
                        Cargar filas a la lista
                      </button>
                    </div>
                  </div>
                )}

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '340px', overflowY: 'auto', paddingRight: '2px' }}>
                {inviteFilas.map((fila, idx) => (
                  <div
                    key={fila.id}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '8px',
                      padding: '10px 12px',
                      borderRadius: '10px',
                      background: '#ffffff',
                      border: '1px solid #e2e8f0',
                    }}
                  >
                    <div style={{ display: 'grid', gridTemplateColumns: metodoAlta === 'directo' ? '26px 1fr 1fr 1.6fr 1fr 0.9fr 34px' : '26px 1fr 1fr 1.6fr 1fr 34px', gap: '8px', alignItems: 'center' }}>
                      <span style={{ fontSize: '12px', fontWeight: 700, color: '#64748b', textAlign: 'center' }}>#{idx + 1}</span>
                      <input
                        type="text"
                        required
                        value={fila.nombre}
                        onChange={(e) => {
                          const val = e.target.value;
                          setInviteFilas((prev) => prev.map((f) => (f.id === fila.id ? { ...f, nombre: val } : f)));
                        }}
                        placeholder="Nombre"
                        style={{ minWidth: 0, height: '36px', padding: '0 10px', boxSizing: 'border-box', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#ffffff', fontSize: '13px', color: '#0f172a', fontWeight: 400 }}
                      />
                      <input
                        type="text"
                        required
                        value={fila.apellido}
                        onChange={(e) => {
                          const val = e.target.value;
                          setInviteFilas((prev) => prev.map((f) => (f.id === fila.id ? { ...f, apellido: val } : f)));
                        }}
                        placeholder="Apellido"
                        style={{ minWidth: 0, height: '36px', padding: '0 10px', boxSizing: 'border-box', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#ffffff', fontSize: '13px', color: '#0f172a', fontWeight: 400 }}
                      />
                      <input
                        ref={(el) => { inviteInputRefs.current[fila.id] = el; }}
                        type="email"
                        required
                        value={fila.email}
                        onChange={(e) => {
                          const val = e.target.value;
                          setInviteFilas((prev) => prev.map((f) => (f.id === fila.id ? { ...f, email: val } : f)));
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            const siguiente = inviteFilas[idx + 1];
                            if (siguiente) {
                              inviteInputRefs.current[siguiente.id]?.focus();
                            } else {
                              agregarFilaInvite(fila.rol, fila.unidadId);
                            }
                          }
                        }}
                        placeholder={`correo${idx + 1}@empresa.com`}
                        style={{ minWidth: 0, height: '36px', padding: '0 10px', boxSizing: 'border-box', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#ffffff', fontSize: '13px', color: '#0f172a', fontWeight: 400 }}
                      />
                      <div style={{ minWidth: 0, height: '36px', boxSizing: 'border-box', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#ffffff', display: 'flex', alignItems: 'center', overflow: 'hidden' }}>
                        <span style={{ padding: '0 7px', height: '100%', display: 'inline-flex', alignItems: 'center', background: '#f8fafc', borderRight: '1px solid #e2e8f0', fontSize: '12px', fontWeight: 600, color: '#475569', userSelect: 'none', flexShrink: 0 }}>
                          {reglaDocumentoPais.dial}
                        </span>
                        <input
                          type="tel"
                          inputMode="numeric"
                          required
                          maxLength={reglaDocumentoPais.maxDigitos}
                          value={fila.telefono}
                          onChange={(e) => {
                            const val = e.target.value.replace(/\D/g, '').slice(0, reglaDocumentoPais.maxDigitos);
                            setInviteFilas((prev) => prev.map((f) => (f.id === fila.id ? { ...f, telefono: val } : f)));
                          }}
                          placeholder={`WhatsApp (${reglaDocumentoPais.maxDigitos})`}
                          style={{ flex: 1, minWidth: 0, height: '100%', padding: '0 8px', border: 'none', outline: 'none', background: 'transparent', fontSize: '13px', color: '#0f172a', fontWeight: 400 }}
                        />
                      </div>
                      {metodoAlta === 'directo' && (
                        <input
                          type="text"
                          required
                          inputMode="numeric"
                          maxLength={reglaDocumentoPais.dniDigitos ?? 18}
                          value={fila.clave}
                          onChange={(e) => {
                            const val = e.target.value.replace(/\D/g, '');
                            setInviteFilas((prev) => prev.map((f) => (f.id === fila.id ? { ...f, clave: val } : f)));
                          }}
                          placeholder={`${reglaDocumentoPais.dniLabel} (${reglaDocumentoPais.dniDigitos ?? '8+'})`}
                          style={{ minWidth: 0, height: '36px', padding: '0 10px', boxSizing: 'border-box', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#ffffff', fontSize: '13px', color: '#0f172a', fontWeight: 400 }}
                        />
                      )}
                      {inviteFilas.length > 1 ? (
                        <button
                          type="button"
                          onClick={() => setInviteFilas((prev) => prev.filter((f) => f.id !== fila.id))}
                          title="Quitar fila"
                          style={{ width: '34px', height: '36px', boxSizing: 'border-box', borderRadius: '8px', border: '1px solid #fecaca', background: '#fef2f2', color: '#b91c1c', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}
                        >
                          <Trash2 size={14} />
                        </button>
                      ) : <span />}
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: '8px', paddingLeft: '34px' }}>
                      <SelectEstilizado
                        value={fila.unidadId}
                        placeholder="Selecciona área / unidad"
                        options={unidadesArea}
                        searchable
                        onChange={(val) => setInviteFilas((prev) => prev.map((f) => (f.id === fila.id ? { ...f, unidadId: val } : f)))}
                      />
                      <SelectEstilizado
                        value={fila.rol}
                        options={[
                          { value: 'editor', label: 'Editor (opera y registra)' },
                          { value: 'viewer', label: 'Visor (solo lectura)' },
                          { value: 'guest', label: 'Invitado (consulta limitada)' },
                        ]}
                        onChange={(val) => {
                          const v = val as 'editor' | 'viewer' | 'guest';
                          setInviteFilas((prev) => prev.map((f) => (f.id === fila.id ? { ...f, rol: v } : f)));
                        }}
                      />
                    </div>
                  </div>
                ))}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap', paddingTop: '6px', borderTop: '1px solid #f1f5f9' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      onClick={() => agregarFilaInvite(inviteFilas[inviteFilas.length - 1]?.rol ?? inviteRolLote, inviteFilas[inviteFilas.length - 1]?.unidadId ?? inviteUnidadLote)}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '6px 11px', borderRadius: '7px', border: '1px solid #bfdbfe', background: '#eff6ff', color: '#1d4ed8', fontSize: '12px', fontWeight: 600, cursor: 'pointer' }}
                    >
                      <Plus size={13} />
                      <span>Agregar fila</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const ult = inviteFilas[inviteFilas.length - 1];
                        const extra = Array.from({ length: 5 }, (_, k) => ({
                          id: `fila-${Date.now()}-${k}-${Math.random().toString(36).slice(2, 5)}`,
                          nombre: '',
                          apellido: '',
                          email: '',
                          telefono: '',
                          clave: '',
                          rol: ult?.rol ?? inviteRolLote,
                          unidadId: ult?.unidadId ?? inviteUnidadLote,
                        }));
                        setInviteFilas((prev) => [...prev, ...extra]);
                      }}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '6px 11px', borderRadius: '7px', border: '1px solid #e2e8f0', background: '#ffffff', color: '#334155', fontSize: '12px', fontWeight: 600, cursor: 'pointer' }}
                    >
                      <Plus size={13} />
                      <span>+ 5 filas</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPegarLoteAbierto((v) => !v)}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '6px 11px', borderRadius: '7px', border: '1px solid #e2e8f0', background: '#ffffff', color: '#0f172a', fontSize: '12px', fontWeight: 600, cursor: 'pointer' }}
                    >
                      <Copy size={13} />
                      <span>Pegar desde Excel / CSV</span>
                    </button>
                  </div>
                  <button
                    type="submit"
                    disabled={enviandoInvite}
                    style={{ ...estiloBotonPrimario, height: '38px', padding: '0 16px', boxSizing: 'border-box', borderRadius: '8px', fontSize: '13.5px', opacity: enviandoInvite ? 0.65 : 1 }}
                  >
                    {metodoAlta === 'correo' ? <Send size={13} /> : <KeyRound size={13} />}
                    <span>
                      {enviandoInvite
                        ? 'Procesando…'
                        : metodoAlta === 'correo'
                          ? `Enviar invitaciones (${inviteFilas.length})`
                          : `Crear accesos directos (${inviteFilas.length})`}
                    </span>
                  </button>
                </div>
              </div>
            )}
          </form>
    )}

    {subTabPermisos === 'usuarios' && (
    <div style={estiloPanel}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '14px', flexWrap: 'wrap', marginBottom: '16px', paddingBottom: '14px', borderBottom: '1px solid #f1f5f9' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '14px' }}>
          <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: '#eff6ff', color: '#0066ff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <Users size={20} />
          </div>
          <div>
            <b style={{ fontSize: '16px', fontWeight: 700, color: '#0f172a', display: 'block', marginBottom: '4px' }}>
              Equipo y accesos
            </b>
            <span style={{ fontSize: '13px', color: '#64748b', lineHeight: 1.45, display: 'block' }}>
              Selecciona un integrante a la izquierda para editar su área, rol base o permisos adicionales.
            </span>
          </div>
        </div>
      </div>

      {aviso && (
        <div
          style={{
            position: 'fixed',
            top: 20,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 9999,
            background: '#ffffff',
            color: '#0f172a',
            border: '1px solid #e2e8f0',
            boxShadow: '0 8px 24px rgba(0,0,0,0.2)',
            padding: '10px 18px',
            borderRadius: '10px',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            fontSize: '13px',
            fontWeight: 600,
          }}
        >
          {aviso.tipo === 'ok' ? (
            <CheckCircle2 size={16} color="#00b96b" />
          ) : aviso.tipo === 'pendiente' ? (
            <Clock size={16} color="#d97706" />
          ) : (
            <ShieldAlert size={16} color="#dc2626" />
          )}
          <span>{aviso.texto}</span>
        </div>
      )}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>

        {inviteFeedback && (
          <div
            role="status"
            style={{
              marginLeft: '20px',
              padding: '10px 14px',
              borderRadius: '10px',
              border: inviteFeedback.tipo === 'ok'
                ? '1px solid #bbf7d0'
                : inviteFeedback.tipo === 'pendiente'
                  ? '1px solid #fde68a'
                  : '1px solid #fecaca',
              background: inviteFeedback.tipo === 'ok'
                ? '#f0fdf4'
                : inviteFeedback.tipo === 'pendiente'
                  ? '#fffbeb'
                  : '#fef2f2',
              color: inviteFeedback.tipo === 'ok'
                ? '#166534'
                : inviteFeedback.tipo === 'pendiente'
                  ? '#92400e'
                  : '#991b1b',
              fontSize: '12.5px',
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '10px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              {inviteFeedback.tipo === 'ok' ? (
                <CheckCircle2 size={15} color="#16a34a" />
              ) : inviteFeedback.tipo === 'pendiente' ? (
                <Clock size={15} color="#d97706" />
              ) : (
                <ShieldAlert size={15} color="#dc2626" />
              )}
              <span>{inviteFeedback.texto}</span>
            </div>
            <button
              type="button"
              onClick={() => setInviteFeedback(null)}
              aria-label="Cerrar aviso"
              style={{ border: 'none', background: 'transparent', color: 'inherit', cursor: 'pointer', fontSize: '14px', lineHeight: 1, padding: '2px 4px' }}
            >
              ×
            </button>
          </div>
        )}

        {credencialesCreadas.length > 0 && (
          <div
            style={{
              marginLeft: '20px',
              padding: '14px',
              borderRadius: '10px',
              border: '1px solid #e2e8f0',
              background: '#f8fafc',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <KeyRound size={15} color="#2563eb" />
                <b style={{ fontSize: '13px', color: '#0f172a' }}>
                  Accesos y avisos listos para entregar ({credencialesCreadas.length})
                </b>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => {
                    const resumen = credencialesCreadas.map((c) => armarMensajeAcceso(c)).join('\n\n---\n\n');
                    navigator.clipboard?.writeText(resumen);
                    setCopiadoResumen(true);
                    window.setTimeout(() => setCopiadoResumen(false), 2000);
                  }}
                  style={{ ...estiloBotonSecundario, height: '32px', padding: '0 10px', boxSizing: 'border-box', fontSize: '12px' }}
                >
                  <Copy size={13} />
                  <span>{copiadoResumen ? 'Resumen copiado' : 'Copiar resumen completo'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCredencialesCreadas([])}
                  style={{ ...estiloBotonSecundario, height: '32px', padding: '0 10px', boxSizing: 'border-box', fontSize: '12px' }}
                >
                  <X size={13} />
                  <span>Ocultar</span>
                </button>
              </div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {credencialesCreadas.map((cred, i) => {
                const msg = armarMensajeAcceso(cred);
                const telWa = cred.telefono ? normalizarTelefonoWa(cred.telefono) : '';
                const waUrl = telWa
                  ? `https://wa.me/${telWa}?text=${encodeURIComponent(msg)}`
                  : `https://wa.me/?text=${encodeURIComponent(msg)}`;
                const correoUrl = resolverEnlaceCorreo(cred.email);
                return (
                  <div
                    key={`${cred.email}-${i}`}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '10px',
                      flexWrap: 'wrap',
                      padding: '10px 12px',
                      borderRadius: '8px',
                      background: '#ffffff',
                      border: '1px solid #e2e8f0',
                    }}
                  >
                    <div style={{ minWidth: '220px', flex: 1 }}>
                      <b style={{ fontSize: '13px', color: '#0f172a', display: 'block' }}>
                        {cred.nombre || cred.email}
                      </b>
                      <div style={{ fontSize: '12px', color: '#475569' }}>
                        {cred.tipo === 'directo' ? (
                          <>
                            Usuario: <b>{cred.email}</b> · Clave provisional: <code style={{ background: '#f1f5f9', padding: '1px 6px', borderRadius: '4px', fontWeight: 700, color: '#0f172a' }}>{cred.password}</code>
                          </>
                        ) : cred.tipo === 'vinculado' ? (
                          <>
                            Cuenta existente vinculada: <b>{cred.email}</b> · Ingresa con su contraseña actual de Qaway
                          </>
                        ) : (
                          <>
                            Invitación enviada a <b>{cred.email}</b> · Bandeja:{' '}
                            <a href={correoUrl} target="_blank" rel="noopener noreferrer" style={{ color: '#2563eb', fontWeight: 600 }}>
                              Abrir correo
                            </a>
                          </>
                        )}
                        {cred.telefono ? ` · Tel: ${cred.telefono}` : ''}
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(msg);
                          setCopiadoIdx(i);
                          window.setTimeout(() => setCopiadoIdx((cur) => (cur === i ? null : cur)), 2000);
                        }}
                        style={{
                          ...estiloBotonSecundario,
                          height: '34px',
                          padding: '0 12px',
                          boxSizing: 'border-box',
                          borderRadius: '8px',
                          fontSize: '12px',
                          lineHeight: '1',
                          margin: 0,
                        }}
                      >
                        <Copy size={13} />
                        <span>{copiadoIdx === i ? 'Copiado' : 'Copiar mensaje'}</span>
                      </button>
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                          ...estiloBotonPrimario,
                          height: '34px',
                          padding: '0 12px',
                          boxSizing: 'border-box',
                          borderRadius: '8px',
                          fontSize: '12px',
                          lineHeight: '1',
                          margin: 0,
                          textDecoration: 'none',
                        }}
                      >
                        <Send size={13} />
                        <span>{cred.tipo === 'directo' ? 'Enviar por WhatsApp' : 'Avisar por WhatsApp'}</span>
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {(() => {
          const q = busquedaUsuario.trim().toLowerCase();
          const usuariosFiltrados = estado.usuarios.filter((u) => {
            if (q) {
              const texto = `${u.nombre ?? ''} ${u.email ?? ''} ${u.id}`.toLowerCase();
              if (!texto.includes(q)) return false;
            }
            if (filtroAreaId === '__SIN_AREA__') {
              return !(miembrosUnidad[u.id] ?? '');
            }
            if (filtroAreaId !== '') {
              return (miembrosUnidad[u.id] ?? '') === filtroAreaId;
            }
            return true;
          });
          const usuarioActivo =
            usuariosFiltrados.find((u) => u.id === usuarioSeleccionadoId) ??
            usuariosFiltrados[0] ??
            null;

          if (estado.usuarios.length === 0) {
            return (
              <p style={estiloTexto}>La empresa no tiene usuarios en el directorio (public.users del tenant).</p>
            );
          }

          return (
            <div style={{ display: 'flex', gap: '16px', alignItems: 'flex-start', flexWrap: 'wrap' }}>
              {/* Columna izquierda: lista maestra de integrantes */}
              <div
                style={{
                  flex: '0 0 330px',
                  maxWidth: '100%',
                  background: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: '12px',
                  padding: '16px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                  boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                  <b style={{ fontSize: '14px', color: '#0f172a' }}>
                    Integrantes ({usuariosFiltrados.length})
                  </b>
                  {(filtroAreaId !== '' || busquedaUsuario.trim() !== '') && (
                    <button
                      type="button"
                      onClick={() => {
                        setFiltroAreaId('');
                        setBusquedaUsuario('');
                      }}
                      style={{ border: 'none', background: 'transparent', color: '#0284c7', fontSize: '11.5px', fontWeight: 600, cursor: 'pointer', padding: 0 }}
                    >
                      Limpiar filtros
                    </button>
                  )}
                </div>

                <div style={{ position: 'relative' }}>
                  <Search size={14} style={{ position: 'absolute', left: '11px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8', pointerEvents: 'none' }} />
                  <input
                    type="text"
                    value={busquedaUsuario}
                    onChange={(e) => setBusquedaUsuario(e.target.value)}
                    placeholder="Buscar integrante..."
                    style={{ width: '100%', height: '36px', padding: '0 12px 0 32px', boxSizing: 'border-box', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#ffffff', fontSize: '13px', color: '#0f172a' }}
                  />
                </div>

                <SelectEstilizado
                  value={filtroAreaId}
                  placeholder="Todas las áreas"
                  searchable
                  searchPlaceholder="Filtrar por área..."
                  options={[
                    { value: '', label: 'Todas las áreas' },
                    { value: '__SIN_AREA__', label: 'Sin área asignada' },
                    ...unidadesArea,
                  ]}
                  onChange={(val) => setFiltroAreaId(val)}
                />

                {sedesSinAreas.length > 0 && (
                  <div style={{ fontSize: '11.5px', color: '#b45309', background: '#fffbeb', border: '1px solid #fde68a', borderRadius: '8px', padding: '6px 8px' }}>
                    Sin áreas asignadas: <b>{sedesSinAreas.join(', ')}</b>. Activa la herencia en Organización y Sedes o asigna áreas a esas sedes.
                  </div>
                )}

                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', maxHeight: '500px', overflowY: 'auto', paddingRight: '2px' }}>
                  {usuariosFiltrados.length === 0 ? (
                    <div style={{ padding: '14px', borderRadius: '8px', border: '1px dashed #cbd5e1', background: '#f8fafc', fontSize: '12.5px', color: '#64748b', textAlign: 'center' }}>
                      No hay integrantes que coincidan con el filtro.
                    </div>
                  ) : (
                    usuariosFiltrados.map((u) => {
                      const borradorItem = borradores[u.id] ?? { rol: u.rol ?? 'visor', permisos: u.permisos ?? [] };
                      const esAdminItem = (u.rol ?? 'visor') === 'admin';
                      const esSeleccionado = usuarioActivo?.id === u.id;
                      const nombreLimpio = u.nombre && u.nombre.trim().toLowerCase() !== (u.email ?? '').trim().toLowerCase()
                        ? u.nombre
                        : null;
                      const rolBadge = esAdminItem
                        ? 'Admin'
                        : borradorItem.permisos.length > 0
                          ? 'Personalizado'
                          : (borradorItem.rol.charAt(0).toUpperCase() + borradorItem.rol.slice(1));
                      const estadoItem = u.membershipStatus === 'invited'
                        ? { label: 'Pendiente', bg: '#fef3c7', color: '#b45309', border: '#fde68a' }
                        : u.mustChangePassword
                          ? { label: 'Por activar', bg: '#fef3c7', color: '#b45309', border: '#fde68a' }
                          : { label: 'Activo', bg: '#ecfdf5', color: '#059669', border: '#a7f3d0' };
                      const unidadIdItem = borradoresUnidad[u.id] ?? (miembrosUnidad[u.id] ?? '');
                      const unidadOpt = unidadesArea.find((opt) => opt.value === unidadIdItem);
                      const sedeAreaTexto = (() => {
                        if (!unidadIdItem || !unidadOpt) return 'Sin sede ni área asignada';
                        if (unidadIdItem.includes('::')) {
                          const sedeIdParte = unidadIdItem.split('::')[0];
                          const sedeOpt = unidadesArea.find((opt) => opt.value === sedeIdParte);
                          return sedeOpt ? `${sedeOpt.label} · ${unidadOpt.label}` : unidadOpt.label;
                        }
                        if (unidadOpt.scope === 'externas') return unidadOpt.label;
                        return `Sede Principal · ${unidadOpt.label}`;
                      })();
                      return (
                        <button
                          key={u.id}
                          type="button"
                          onClick={() => setUsuarioSeleccionadoId(u.id)}
                          style={{
                            width: '100%',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '10px',
                            padding: '10px 12px',
                            borderRadius: '10px',
                            border: esSeleccionado ? '1px solid #93c5fd' : '1px solid #e2e8f0',
                            background: esSeleccionado ? '#eff6ff' : '#ffffff',
                            cursor: 'pointer',
                            textAlign: 'left',
                            transition: 'all 0.12s ease',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                            <div
                              style={{
                                width: '32px',
                                height: '32px',
                                borderRadius: '999px',
                                background: esSeleccionado ? '#dbeafe' : '#f1f5f9',
                                color: esSeleccionado ? '#1d4ed8' : '#64748b',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                flexShrink: 0,
                              }}
                            >
                              {esAdminItem ? <ShieldCheck size={15} /> : <Users size={15} />}
                            </div>
                            <div style={{ minWidth: 0 }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', minWidth: 0 }}>
                                <span style={{ fontSize: '13px', fontWeight: 600, color: '#0f172a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                  {nombreLimpio ?? (u.email ?? u.id)}
                                </span>
                                <span
                                  style={{
                                    fontSize: '10px',
                                    fontWeight: 600,
                                    padding: '1px 6px',
                                    borderRadius: '999px',
                                    flexShrink: 0,
                                    background: estadoItem.bg,
                                    color: estadoItem.color,
                                    border: `1px solid ${estadoItem.border}`,
                                  }}
                                >
                                  {estadoItem.label}
                                </span>
                              </div>
                              <div style={{ fontSize: '11.5px', color: '#64748b', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                {u.email ?? u.id}
                              </div>
                              <div
                                title={sedeAreaTexto}
                                style={{
                                  fontSize: '11px',
                                  color: unidadOpt ? '#475569' : '#94a3b8',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                  whiteSpace: 'nowrap',
                                  marginTop: '1px',
                                }}
                              >
                                {sedeAreaTexto}
                              </div>
                            </div>
                          </div>
                          <span
                            style={{
                              fontSize: '11px',
                              fontWeight: 600,
                              padding: '3px 8px',
                              borderRadius: '999px',
                              flexShrink: 0,
                              background: esAdminItem
                                ? '#eef2ff'
                                : borradorItem.permisos.length > 0
                                  ? '#dbeafe'
                                  : '#f1f5f9',
                              color: esAdminItem
                                ? '#4338ca'
                                : borradorItem.permisos.length > 0
                                  ? '#1d4ed8'
                                  : '#475569',
                              border: `1px solid ${esAdminItem ? '#c7d2fe' : borradorItem.permisos.length > 0 ? '#bfdbfe' : '#e2e8f0'}`,
                            }}
                          >
                            {rolBadge}
                          </span>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Columna derecha: detalle de asignación del integrante seleccionado */}
              <div
                style={{
                  flex: '1 1 520px',
                  minWidth: '300px',
                  background: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: '12px',
                  padding: '20px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '16px',
                  boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)',
                }}
              >
                {!usuarioActivo ? (
                  <div style={{ padding: '32px 16px', textAlign: 'center', color: '#64748b', fontSize: '13px' }}>
                    Selecciona un integrante de la lista para gestionar su área, rol y llaves de acceso.
                  </div>
                ) : (() => {
                  const u = usuarioActivo;
                  const esAdmin = (u.rol ?? 'visor') === 'admin';
                  const borrador = borradores[u.id] ?? { rol: 'visor', permisos: [] };
                  const areaBorrador = borradoresUnidad[u.id] ?? (miembrosUnidad[u.id] ?? '');
                  const areaGuardada = miembrosUnidad[u.id] ?? '';
                  const areaActualObj = unidadesArea.find((opt) => opt.value === areaBorrador);
                  const sucio =
                    areaBorrador !== areaGuardada ||
                    borrador.rol !== (u.rol ?? 'visor') ||
                    borrador.permisos.length !== u.permisos.length ||
                    borrador.permisos.some((k) => !u.permisos.includes(k));
                  const nombreLimpio = u.nombre && u.nombre.trim().toLowerCase() !== (u.email ?? '').trim().toLowerCase()
                    ? u.nombre
                    : null;
                  const opcionesRol = [
                    ...ROLES_GP.filter((r) => r !== 'admin').map((r) => ({ value: r, label: etiquetaRol(r) })),
                    ...(!ROLES_GP.includes(borrador.rol as (typeof ROLES_GP)[number]) && borrador.rol
                      ? [{ value: borrador.rol, label: `${borrador.rol} (actual)` }]
                      : []),
                  ];
                  const esPersonalizado = !esAdmin && borrador.permisos.length > 0;
                  const waHref = (() => {
                    const link = `${window.location.origin}/login?redirect=${encodeURIComponent('/hub/gestor_proyectos')}`;
                    const saludo = nombreLimpio ? `Hola ${nombreLimpio},` : 'Hola,';
                    const msg = u.mustChangePassword
                      ? `${saludo} recuerda ingresar al Gestor de Proyectos con tu correo ${u.email ?? ''} y cambiar tu clave provisional en tu primer acceso: ${link}`
                      : `${saludo} puedes ingresar al Gestor de Proyectos aquí: ${link}`;
                    const telWa = u.phone ? normalizarTelefonoWa(u.phone) : '';
                    return telWa
                      ? `https://wa.me/${telWa}?text=${encodeURIComponent(msg)}`
                      : `https://wa.me/?text=${encodeURIComponent(msg)}`;
                  })();

                  return (
                    <>
                      {/* Cabecera del integrante */}
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap', paddingBottom: '14px', borderBottom: '1px solid #f1f5f9' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
                          <div
                            style={{
                              width: '40px',
                              height: '40px',
                              borderRadius: '999px',
                              background: '#eff6ff',
                              color: '#1d4ed8',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0,
                            }}
                          >
                            {esAdmin ? <ShieldCheck size={18} /> : <Users size={18} />}
                          </div>
                          <div style={{ minWidth: 0 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                              <b style={{ fontSize: '15px', color: '#0f172a' }}>{nombreLimpio ?? (u.email ?? u.id)}</b>
                              <span
                                style={{
                                  fontSize: '11px',
                                  fontWeight: 600,
                                  padding: '2px 8px',
                                  borderRadius: '999px',
                                  background: (u.membershipStatus === 'invited' || u.mustChangePassword) ? '#fef3c7' : '#ecfdf5',
                                  color: (u.membershipStatus === 'invited' || u.mustChangePassword) ? '#b45309' : '#059669',
                                  border: `1px solid ${(u.membershipStatus === 'invited' || u.mustChangePassword) ? '#fde68a' : '#a7f3d0'}`,
                                }}
                              >
                                {u.membershipStatus === 'invited'
                                  ? 'Pendiente de aceptación'
                                  : u.mustChangePassword
                                    ? 'Pendiente de ingreso'
                                    : 'Activo'}
                              </span>
                            </div>
                            <div style={{ fontSize: '12px', color: '#64748b', marginTop: '2px' }}>
                              {u.email ?? u.id}
                              {u.phone ? ` · ${u.phone}` : ''}
                              {` · Área: ${areaActualObj ? areaActualObj.label : 'Sin área asignada'}`}
                            </div>
                          </div>
                        </div>

                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            padding: '5px 12px',
                            borderRadius: '999px',
                            fontSize: '12px',
                            fontWeight: 600,
                            background: esAdmin ? '#eef2ff' : esPersonalizado ? '#f5f3ff' : '#f1f5f9',
                            color: esAdmin ? '#4338ca' : esPersonalizado ? '#6d28d9' : '#334155',
                            border: `1px solid ${esAdmin ? '#c7d2fe' : esPersonalizado ? '#ddd6fe' : '#e2e8f0'}`,
                          }}
                        >
                          {esAdmin ? (
                            <>
                              <ShieldCheck size={13} />
                              <span>Administrador de empresa</span>
                            </>
                          ) : esPersonalizado ? (
                            <>
                              <Key size={13} />
                              <span>Acceso personalizado ({borrador.permisos.length})</span>
                            </>
                          ) : (
                            <span>Rol: {etiquetaRol(borrador.rol)}</span>
                          )}
                        </span>
                      </div>



                      {esAdmin ? (
                        <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start', padding: '12px 14px', borderRadius: '10px', background: '#eff6ff', border: '1px solid #bfdbfe', color: '#1e40af', fontSize: '12.5px', lineHeight: 1.5 }}>
                          <ShieldCheck size={16} style={{ flexShrink: 0, marginTop: '2px' }} />
                          <span>
                            Este integrante es <b>Administrador de empresa</b>. Tiene acceso total a todos los módulos y llaves de Gestor de Proyectos; no requiere configuración adicional.
                          </span>
                        </div>
                      ) : (
                        <>
                          {/* Nivel de acceso: 2 tarjetas */}
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            <span style={{ fontSize: '12px', fontWeight: 600, color: '#334155' }}>Nivel de acceso</span>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '10px' }}>
                              <div
                                onClick={() =>
                                  setBorradores((prev) => ({
                                    ...prev,
                                    [u.id]: { ...borrador, permisos: [] },
                                  }))
                                }
                                style={{
                                  padding: '12px 14px',
                                  borderRadius: '10px',
                                  border: !esPersonalizado ? '1.5px solid #0284c7' : '1px solid #e2e8f0',
                                  background: !esPersonalizado ? '#f0f9ff' : '#ffffff',
                                  cursor: 'pointer',
                                  display: 'flex',
                                  flexDirection: 'column',
                                  gap: '8px',
                                }}
                              >
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                  <span
                                    style={{
                                      width: '15px',
                                      height: '15px',
                                      borderRadius: '999px',
                                      border: !esPersonalizado ? '5px solid #0284c7' : '1.5px solid #94a3b8',
                                      boxSizing: 'border-box',
                                      flexShrink: 0,
                                    }}
                                  />
                                  <b style={{ fontSize: '13px', color: '#0f172a' }}>Rol del sistema</b>
                                </div>
                                <span style={{ fontSize: '11.5px', color: '#64748b' }}>Usa un rol predefinido.</span>
                                <div onClick={(e) => e.stopPropagation()}>
                                  <SelectEstilizado
                                    value={borrador.rol}
                                    options={opcionesRol}
                                    onChange={(val) =>
                                      // El rol trae sus llaves mínimas: no se marca una por una.
                                      setBorradores((prev) => ({
                                        ...prev,
                                        [u.id]: { rol: val, permisos: llavesMinimasDe(val) },
                                      }))
                                    }
                                  />
                                </div>
                              </div>

                              <div
                                style={{
                                  padding: '12px 14px',
                                  borderRadius: '10px',
                                  border: esPersonalizado ? '1.5px solid #0284c7' : '1px solid #e2e8f0',
                                  background: esPersonalizado ? '#f0f9ff' : '#ffffff',
                                  display: 'flex',
                                  flexDirection: 'column',
                                  gap: '6px',
                                }}
                              >
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                  <span
                                    style={{
                                      width: '15px',
                                      height: '15px',
                                      borderRadius: '999px',
                                      border: esPersonalizado ? '5px solid #0284c7' : '1.5px solid #94a3b8',
                                      boxSizing: 'border-box',
                                      flexShrink: 0,
                                    }}
                                  />
                                  <b style={{ fontSize: '13px', color: '#0f172a' }}>Acceso personalizado</b>
                                </div>
                                <span style={{ fontSize: '11.5px', color: '#64748b', lineHeight: 1.4 }}>
                                  Define llaves específicas sin darle todos los permisos de Admin. Marca abajo las llaves que necesita.
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Tabla de llaves dedicadas (v1) */}
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                              <span style={{ fontSize: '12px', fontWeight: 600, color: '#334155', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                                <Key size={13} />
                                <span>Llaves dedicadas (v1)</span>
                              </span>
                              {borrador.permisos.length > 0 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setBorradores((prev) => ({ ...prev, [u.id]: { ...borrador, permisos: [] } }))
                                  }
                                  style={{ border: 'none', background: 'transparent', color: '#64748b', fontSize: '11.5px', fontWeight: 600, cursor: 'pointer', padding: 0 }}
                                >
                                  Limpiar llaves
                                </button>
                              )}
                            </div>

                            <div style={{ fontSize: '11.5px', color: '#64748b' }}>
                              El rol marca sus llaves mínimas al elegirlo. Aquí solo ajustas excepciones.
                              Con el rol <b>Editor</b> ya quedan marcadas «Editar proyecto» y «Administrar EDT».
                            </div>

                            <div style={{ border: '1px solid #e2e8f0', borderRadius: '10px', overflow: 'hidden', background: '#ffffff' }}>
                              {LLAVES_V1.map((llave, idx) => {
                                const activa = borrador.permisos.includes(llave);
                                const infoEsquema = ESQUEMA_PERMISOS.find((p) => p.llaveCurable === llave);
                                return (
                                  <label
                                    key={llave}
                                    style={{
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'space-between',
                                      gap: '12px',
                                      padding: '10px 14px',
                                      borderTop: idx === 0 ? 'none' : '1px solid #f1f5f9',
                                      background: activa ? '#f8fafc' : '#ffffff',
                                      cursor: 'pointer',
                                    }}
                                  >
                                    <div style={{ minWidth: 0 }}>
                                      <div style={{ fontSize: '13px', fontWeight: 600, color: '#0f172a' }}>
                                        {ETIQUETAS_LLAVE[llave] ?? llave}
                                      </div>
                                      {infoEsquema && (
                                        <div style={{ fontSize: '11.5px', color: '#64748b', marginTop: '2px' }}>
                                          {infoEsquema.grupo} · {infoEsquema.descripcion}
                                        </div>
                                      )}
                                    </div>
                                    <input
                                      type="checkbox"
                                      checked={activa}
                                      onChange={() =>
                                        setBorradores((prev) => ({
                                          ...prev,
                                          [u.id]: {
                                            ...borrador,
                                            permisos: activa
                                              ? borrador.permisos.filter((k) => k !== llave)
                                              : [...borrador.permisos, llave],
                                          },
                                        }))
                                      }
                                      style={{ width: '16px', height: '16px', accentColor: '#0284c7', cursor: 'pointer', flexShrink: 0 }}
                                    />
                                  </label>
                                );
                              })}
                            </div>
                          </div>
                        </>
                      )}

                      {/* Pie de acciones */}
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap', paddingTop: '12px', borderTop: '1px solid #f1f5f9' }}>
                        <a
                          href={waHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={u.phone ? `Enviar mensaje por WhatsApp a ${u.phone}` : 'Enviar mensaje por WhatsApp'}
                          style={{
                            ...estiloBotonSecundario,
                            marginTop: 0,
                            height: '36px',
                            padding: '0 14px',
                            boxSizing: 'border-box',
                            borderRadius: '8px',
                            fontSize: '12.5px',
                            textDecoration: 'none',
                          }}
                        >
                          <Send size={13} />
                          <span>WhatsApp</span>
                        </a>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <button
                            type="button"
                            disabled={!sucio || guardandoId === u.id}
                            onClick={() => {
                              setBorradores((prev) => ({
                                ...prev,
                                [u.id]: { rol: u.rol ?? 'visor', permisos: u.permisos ?? [] },
                              }));
                              setBorradoresUnidad((prev) => ({
                                ...prev,
                                [u.id]: miembrosUnidad[u.id] ?? '',
                              }));
                            }}
                            style={{
                              ...estiloBotonSecundario,
                              marginTop: 0,
                              height: '36px',
                              padding: '0 14px',
                              borderRadius: '8px',
                              opacity: sucio ? 1 : 0.45,
                              cursor: sucio ? 'pointer' : 'default',
                            }}
                          >
                            Cancelar
                          </button>
                          <button
                            type="button"
                            style={{
                              ...estiloBotonPrimario,
                              height: '36px',
                              padding: '0 16px',
                              borderRadius: '8px',
                              opacity: sucio ? 1 : 0.5,
                              cursor: sucio ? 'pointer' : 'default',
                            }}
                            disabled={!sucio || guardandoId === u.id}
                            onClick={() => guardar(u)}
                          >
                            <Save size={13} />
                            <span>{guardandoId === u.id ? 'Guardando…' : 'Guardar cambios'}</span>
                          </button>
                        </div>
                      </div>
                    </>
                  );
                })()}
              </div>
            </div>
          );
        })()}
      </div>
    </div>
    )}

      {/* Pestaña 1: Roles y permisos (maestro-detalle) */}
      {subTabPermisos === 'llaves' && (() => {
        const metaRoles: Array<{
          key: 'admin' | 'editor' | 'operativo' | 'visor';
          titulo: string;
          resumen: string;
          descripcion: string;
          icono: React.ReactNode;
        }> = [
          {
            key: 'admin',
            titulo: 'Administrador',
            resumen: 'Acceso total al sistema',
            descripcion: 'Acceso total al sistema y administración de la empresa.',
            icono: <ShieldCheck size={16} />,
          },
          {
            key: 'editor',
            titulo: 'Editor',
            resumen: 'Crea y gestiona proyectos',
            descripcion: 'Crea proyectos, estructura EDT y gestiona cronogramas.',
            icono: <Pencil size={16} />,
          },
          {
            key: 'operativo',
            titulo: 'Operativo',
            resumen: 'Registra avances y tareas',
            descripcion: 'Registra avances reales y actualiza tareas asignadas.',
            icono: <Users size={16} />,
          },
          {
            key: 'visor',
            titulo: 'Visor',
            resumen: 'Solo consulta',
            descripcion: 'Consulta proyectos, reportes y tableros sin modificar datos.',
            icono: <CheckCircle2 size={16} />,
          },
        ];
        const metaActivo = metaRoles.find((r) => r.key === rolSeleccionado) ?? metaRoles[0];
        const gruposModulos = ['Proyectos', 'Estructura EDT', 'Tareas y Seguimiento', 'Equipo y Gobernanza', 'Organización'] as const;

        return (
          <div style={{ display: 'flex', gap: '16px', alignItems: 'flex-start', flexWrap: 'wrap' }}>
            {/* Columna izquierda: Roles (4) */}
            <div
              style={{
                flex: '0 0 280px',
                maxWidth: '100%',
                background: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: '12px',
                padding: '16px',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
                boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)',
              }}
            >
              <b style={{ fontSize: '14px', color: '#0f172a', marginBottom: '2px' }}>
                Roles ({metaRoles.length})
              </b>
              {metaRoles.map((r) => {
                const activo = r.key === rolSeleccionado;
                const cantidadUsuarios = estado.usuarios.filter((u) => (u.rol ?? 'visor') === r.key).length;
                return (
                  <button
                    key={r.key}
                    type="button"
                    onClick={() => setRolSeleccionado(r.key)}
                    style={{
                      width: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '10px',
                      padding: '12px',
                      borderRadius: '10px',
                      border: activo ? '1px solid #93c5fd' : '1px solid #e2e8f0',
                      background: activo ? '#eff6ff' : '#ffffff',
                      cursor: 'pointer',
                      textAlign: 'left',
                      transition: 'all 0.12s ease',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                      <div
                        style={{
                          width: '32px',
                          height: '32px',
                          borderRadius: '8px',
                          background: activo ? '#dbeafe' : '#f1f5f9',
                          color: activo ? '#1d4ed8' : '#64748b',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }}
                      >
                        {r.icono}
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: '13.5px', fontWeight: 600, color: '#0f172a' }}>{r.titulo}</div>
                        <div style={{ fontSize: '11.5px', color: '#64748b', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {r.resumen}
                        </div>
                      </div>
                    </div>
                    <span
                      style={{
                        fontSize: '11px',
                        fontWeight: 600,
                        color: activo ? '#1d4ed8' : '#64748b',
                        background: activo ? '#dbeafe' : '#f1f5f9',
                        borderRadius: '999px',
                        padding: '2px 8px',
                        flexShrink: 0,
                      }}
                    >
                      {cantidadUsuarios}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Columna derecha: detalle de permisos del rol */}
            <div
              style={{
                flex: '1 1 540px',
                minWidth: '300px',
                maxHeight: 'calc(100vh - 260px)',
                overflowY: 'auto',
                background: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: '12px',
                padding: '20px',
                display: 'flex',
                flexDirection: 'column',
                gap: '16px',
                boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)',
              }}
            >
              {/* Cabecera del rol */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap', paddingBottom: '14px', borderBottom: '1px solid #f1f5f9' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div
                    style={{
                      width: '40px',
                      height: '40px',
                      borderRadius: '10px',
                      background: '#eff6ff',
                      color: '#1d4ed8',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    {metaActivo.icono}
                  </div>
                  <div>
                    <b style={{ fontSize: '16px', color: '#0f172a', display: 'block' }}>{metaActivo.titulo}</b>
                    <span style={{ fontSize: '12.5px', color: '#64748b' }}>{metaActivo.descripcion}</span>
                  </div>
                </div>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '4px 12px',
                    borderRadius: '999px',
                    background: '#ecfdf5',
                    border: '1px solid #a7f3d0',
                    color: '#059669',
                    fontSize: '12px',
                    fontWeight: 600,
                  }}
                >
                  <CheckCircle2 size={13} />
                  <span>Rol del sistema</span>
                </span>
              </div>

              {/* Control global de Línea Base */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '12px',
                  padding: '10px 14px',
                  borderRadius: '10px',
                  border: '1px solid #e2e8f0',
                  background: '#f8fafc',
                }}
              >
                <div>
                  <strong style={{ display: 'block', fontSize: '13px', color: '#0f172a' }}>
                    Protección de Línea Base oficial
                  </strong>
                  <span style={{ fontSize: '12px', color: '#64748b' }}>
                    Restringe a administradores el restablecimiento de la Línea Base aprobada en el Gantt (bloquea a editores).
                  </span>
                </div>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '12.5px', fontWeight: 600, color: '#0f172a', cursor: 'pointer', flexShrink: 0 }}>
                  <input
                    type="checkbox"
                    checked={bloquearResetLineaBase}
                    onChange={(e) => toggleProteccionLineaBase(e.target.checked)}
                    style={{ accentColor: '#0284c7' }}
                  />
                  <span>Solo administradores</span>
                </label>
              </div>

              {/* Tabla de permisos por módulo */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <b style={{ fontSize: '14px', color: '#0f172a' }}>Permisos por módulo</b>
                <div style={{ border: '1px solid #e2e8f0', borderRadius: '10px', overflow: 'hidden', background: '#ffffff' }}>
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'minmax(170px, 1fr) minmax(240px, 2fr)',
                      gap: '12px',
                      padding: '10px 14px',
                      background: '#f8fafc',
                      borderBottom: '1px solid #e2e8f0',
                      fontSize: '12px',
                      fontWeight: 600,
                      color: '#475569',
                    }}
                  >
                    <span>Módulo</span>
                    <span>Capacidades del rol {metaActivo.titulo}</span>
                  </div>

                  {gruposModulos.map((grupo, idxGrupo) => {
                    const items = ESQUEMA_PERMISOS.filter((p) => p.grupo === grupo);
                    const iconoGrupo = grupo === 'Proyectos'
                      ? <FolderKanban size={15} color="#2563eb" />
                      : grupo === 'Estructura EDT'
                        ? <Layers size={15} color="#2563eb" />
                        : grupo === 'Tareas y Seguimiento'
                          ? <CheckSquare size={15} color="#2563eb" />
                          : <Users size={15} color="#2563eb" />;

                    return (
                      <div
                        key={grupo}
                        style={{
                          display: 'grid',
                          gridTemplateColumns: 'minmax(170px, 1fr) minmax(240px, 2fr)',
                          gap: '12px',
                          padding: '14px',
                          borderTop: idxGrupo === 0 ? 'none' : '1px solid #f1f5f9',
                          alignItems: 'start',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', paddingTop: '2px' }}>
                          <span style={{ width: '28px', height: '28px', borderRadius: '7px', background: '#eff6ff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                            {iconoGrupo}
                          </span>
                          <div>
                            <div style={{ fontSize: '13px', fontWeight: 600, color: '#0f172a' }}>{grupo}</div>
                            <div style={{ fontSize: '11px', color: '#64748b' }}>
                              {items.length} {items.length === 1 ? 'capacidad' : 'capacidades'}
                            </div>
                          </div>
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                          {items.map((item) => {
                            const incluidoEnRol =
                              rolSeleccionado === 'admin' ||
                              item.rolesBase.includes(rolSeleccionado);
                            return (
                              <div
                                key={item.id}
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'space-between',
                                  gap: '10px',
                                  padding: '6px 10px',
                                  borderRadius: '8px',
                                  background: incluidoEnRol ? '#f8fafc' : '#ffffff',
                                  border: `1px solid ${incluidoEnRol ? '#e2e8f0' : '#f1f5f9'}`,
                                }}
                              >
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                                  <span
                                    style={{
                                      width: '16px',
                                      height: '16px',
                                      borderRadius: '4px',
                                      background: incluidoEnRol ? '#2563eb' : '#ffffff',
                                      border: incluidoEnRol ? '1px solid #2563eb' : '1px solid #cbd5e1',
                                      color: '#ffffff',
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      flexShrink: 0,
                                    }}
                                  >
                                    {incluidoEnRol && <Check size={11} strokeWidth={3} />}
                                  </span>
                                  <span style={{ fontSize: '12.5px', fontWeight: incluidoEnRol ? 600 : 400, color: incluidoEnRol ? '#0f172a' : '#64748b' }}>
                                    {item.nombre}
                                  </span>
                                </div>
                                {item.llaveCurable && !incluidoEnRol && (
                                  <span
                                    title="Se puede otorgar de forma puntual en Asignación a usuarios"
                                    style={{
                                      fontSize: '10.5px',
                                      fontWeight: 600,
                                      padding: '2px 7px',
                                      borderRadius: '999px',
                                      background: '#eff6ff',
                                      color: '#1d4ed8',
                                      border: '1px solid #bfdbfe',
                                      whiteSpace: 'nowrap',
                                      flexShrink: 0,
                                    }}
                                  >
                                    Permiso adicional
                                  </span>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Caja informativa inferior */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '12px',
                  flexWrap: 'wrap',
                  padding: '12px 14px',
                  borderRadius: '10px',
                  background: '#eff6ff',
                  border: '1px solid #bfdbfe',
                  color: '#1e40af',
                  fontSize: '12.5px',
                }}
              >
                <div>
                  <b style={{ display: 'block', marginBottom: '2px' }}>¿Cómo funciona?</b>
                  <span>
                    Cada rol define el nivel de acceso base por módulo. Puedes asignar un rol o permisos adicionales puntuales a cada integrante en <b>Asignación a usuarios</b>.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setSubTabPermisos('usuarios')}
                  style={{
                    ...estiloBotonSecundario,
                    marginTop: 0,
                    height: '32px',
                    padding: '0 12px',
                    borderColor: '#93c5fd',
                    color: '#1d4ed8',
                  }}
                >
                  Ir a Equipo y accesos
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}

function Aviso({ icono, titulo, texto }: { icono: React.ReactNode; titulo: string; texto: string }) {
  return (
    <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start', padding: '12px 14px', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px' }}>
      <span style={{ color: '#0284c7', flexShrink: 0, marginTop: '2px' }}>{icono}</span>
      <div>
        <b style={{ fontSize: '13px', color: '#0f172a' }}>{titulo}</b>
        <p style={{ margin: '3px 0 0', fontSize: '12px', color: '#475569' }}>{texto}</p>
      </div>
    </div>
  );
}

const estiloPanel: React.CSSProperties = {
  background: '#ffffff',
  border: '1px solid #e2e8f0',
  borderRadius: '12px',
  padding: '24px',
  boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)',
};

const estiloTexto: React.CSSProperties = { fontSize: '12.5px', color: '#475569', margin: 0 };

const estiloFila: React.CSSProperties = {
  display: 'flex',
  gap: '16px',
  alignItems: 'flex-start',
  padding: '14px 18px',
  border: '1px solid #e2e8f0',
  borderRadius: '8px',
  background: '#f8fafc',
};

const estiloSelect: React.CSSProperties = {
  height: '30px',
  padding: '0 8px',
  border: '1px solid #cbd5e1',
  borderRadius: '6px',
  fontSize: '12px',
  background: '#ffffff',
};

const estiloBotonPrimario: React.CSSProperties = {
  height: '32px',
  padding: '0 12px',
  border: 'none',
  background: '#0284c7',
  color: '#ffffff',
  borderRadius: '6px',
  fontSize: '12px',
  fontWeight: 650,
  display: 'inline-flex',
  alignItems: 'center',
  gap: '5px',
  whiteSpace: 'nowrap',
};

const estiloBotonSecundario: React.CSSProperties = {
  ...estiloBotonPrimario,
  background: '#ffffff',
  color: '#475569',
  border: '1px solid #cbd5e1',
  marginTop: '10px',
};
