import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Building, Building2, Check, CheckCircle2, ChevronDown, ChevronRight, CornerDownRight, Globe2, GripVertical, Landmark, Layers, MapPin, Pencil, Plus, Search, ShieldAlert, ShieldCheck, Trash2, X } from 'lucide-react';
import { SaveHistoryToolbar, useModoSync } from '../../shared/project-shell';
import { supabase } from '../../services/supabaseClient';
import { usePerfilGp } from '../../services/gpPermisosService';
import { construirBorradoresPlantilla, type GestorUnitBorrador, type PlantillaSector } from '../../services/organizacionPlantillas';
import { clonarAreasBaseASede, crearEstructuraDesdePlantilla, esAreaSoloMatriz, nombreRaizSucursal, replicarAreasDeSedeATodas } from '../../services/organizacionEscritura';
import { calcularNumeracion } from '../../services/organizacionJerarquia';
import { aNodosJerarquia, fallbackInsercionDesde, listarUnidadesParaJerarquia, listarAreasParaJerarquia } from '../../services/organizacionJerarquiaLectura';
import SelectEstilizado from './SelectEstilizado';
import { SedeUbicacionFields, type DatosUbicacionSede } from './SedeUbicacionFields';

interface SedeRow {
  id: string;
  nombre: string;
  tipo_codigo: string | null;
  es_principal: boolean;
  sede_padre_id: string | null;
  orden?: number | null;
  pais: string | null;
  departamento: string | null;
  provincia: string | null;
  distrito: string | null;
  ubigeo: string | null;
  direccion: string | null;
  referencia_ubicacion: string | null;
  latitud: number | string | null;
  longitud: number | string | null;
}

interface UnidadRow {
  id: string;
  codigo_jerarquico: string | null;
  nombre_estandar: string;
  alias: string | null;
  nivel: number;
  ruta?: string;
  parentUnitId: string | null;
  unitType: string;
}

interface ConfigGestionRow {
  id: string;
  unidad_responsable_id: string | null;
  alcance_asignacion_tareas: 'ninguna' | 'autorizadas' | 'todas';
  puede_dar_seguimiento: boolean;
  puede_programar_reuniones: boolean;
  puede_gestionar_participantes: boolean;
  puede_solicitar_informacion: boolean;
  activo: boolean;
  metadata: Record<string, unknown> | null;
}

type ModoSedes = '' | 'una' | 'varias' | 'sin_sede';

const ORG_CACHE = new Map<string, { sRes: any; gRes: any; jerarquia: any[] }>();

export const OrganizacionTab: React.FC<{ onSedePrincipalStatusChange?: (falta: boolean) => void }> = ({
  onSedePrincipalStatusChange,
}) => {
  const { perfil } = usePerfilGp();
  const [sector, setSector] = useState<PlantillaSector>('publico');
  const [unidades, setUnidades] = useState<UnidadRow[]>([]);
  const [sedes, setSedes] = useState<SedeRow[]>([]);
  const [loading, setLoading] = useState<boolean>(() => !(perfil?.tenantId && ORG_CACHE.has(perfil.tenantId)));
  const hasOrgCache = Boolean(perfil?.tenantId && ORG_CACHE.has(perfil.tenantId));
  const effectiveLoading = loading && !hasOrgCache;
  const [saving, setSaving] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(null), 3000);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [aliasDraft, setAliasDraft] = useState<string>('');
  const [arbolExpandido, setArbolExpandido] = useState<boolean>(false);
  const [editandoSector, setEditandoSector] = useState<boolean>(false);
  const [editandoSedes, setEditandoSedes] = useState<boolean>(false);
  const [sucursalesLecturaAbiertas, setSucursalesLecturaAbiertas] = useState<boolean>(false);
  const { modoSync } = useModoSync();
  const [confirmDeleteSedeId, setConfirmDeleteSedeId] = useState<string | null>(null);
  const [orderUndoStack, setOrderUndoStack] = useState<SedeRow[][]>([]);
  const [orderRedoStack, setOrderRedoStack] = useState<SedeRow[][]>([]);
  const [dirtyOrderSedes, setDirtyOrderSedes] = useState<boolean>(false);
  const [dirtyUpdatedSedeIds, setDirtyUpdatedSedeIds] = useState<Set<string>>(() => new Set());
  const [pendingModoCritico, setPendingModoCritico] = useState<'sin_sede' | 'una' | null>(null);
  const [dragSedeId, setDragSedeId] = useState<string | null>(null);
  const [dragOverSedeId, setDragOverSedeId] = useState<string | null>(null);
  const [editandoGobernanza, setEditandoGobernanza] = useState<boolean>(false);

  const [sedeCentral, setSedeCentral] = useState<DatosUbicacionSede>({
    nombre: 'Sede Principal',
    pais: 'Perú',
    departamento: 'Lima',
    provincia: 'Lima',
    distrito: 'Miraflores',
    ubigeo: '',
    direccion: '',
    referencia: '',
    latitud: '',
    longitud: '',
  });
  const [cantidadSedes, setCantidadSedes] = useState('1');
  const MOSTRAR_CONTADOR_SEDES = false;
  const MOSTRAR_PASO_4_ALCANCE = false;
  const [cantidadGuardada, setCantidadGuardada] = useState<number | null>(null);
  const [registrandoExternas, setRegistrandoExternas] = useState(false);
  const [externas, setExternas] = useState<DatosUbicacionSede[]>([]);
  const [sucursalActivaIdx, setSucursalActivaIdx] = useState(0);
  const nuevaSedeFormRef = useRef<HTMLFormElement | null>(null);
  // Sólo "central + externas": el mapa se pliega al guardar la principal y el
  // aviso de registro de externas se puede dejar para después.
  const [mapaSedeCentralAbierto, setMapaSedeCentralAbierto] = useState(false);
  const [omitirRegistroExternas, setOmitirRegistroExternas] = useState(false);
  const [sedeExternaEditId, setSedeExternaEditId] = useState<string | null>(null);
  const [sedeExternaDraft, setSedeExternaDraft] = useState<DatosUbicacionSede | null>(null);
  const [sedesAbiertas, setSedesAbiertas] = useState<Record<string, boolean>>({});
  const [editandoPaso4, setEditandoPaso4] = useState<boolean>(false);
  const [filtroSedeTexto, setFiltroSedeTexto] = useState('');
  const [filtroSedeDepto, setFiltroSedeDepto] = useState('');
  const [filtroSedeDistrito, setFiltroSedeDistrito] = useState('');
  const [limiteSedesVisibles, setLimiteSedesVisibles] = useState(8);

  // Pasos 4 y 5: gobernanza de la gestion de proyectos (tabla ya existente).
  const [configGestion, setConfigGestion] = useState<ConfigGestionRow | null>(null);
  const [unidadResponsableId, setUnidadResponsableId] = useState('');
  const [alcanceAsignacion, setAlcanceAsignacion] = useState<'ninguna' | 'autorizadas' | 'todas'>('ninguna');
  const [puedeDarSeguimiento, setPuedeDarSeguimiento] = useState(true);
  const [puedeProgramarReuniones, setPuedeProgramarReuniones] = useState(true);
  const [puedeGestionarParticipantes, setPuedeGestionarParticipantes] = useState(true);
  const [puedeSolicitarInformacion, setPuedeSolicitarInformacion] = useState(true);
  const [guardandoGestion, setGuardandoGestion] = useState(false);

  // Paso 1: cardinalidad de sedes. La sede central siempre tiene jerarquia
  // propia; "varias" significa que ademas hay sedes externas. No crea columnas.
  const [modoSedes, setModoSedes] = useState<ModoSedes>('');

  // Misma plantilla para la vista previa y para la escritura: asi lo que se
  // muestra coincide exactamente con lo que se guarda.
  const plantillaPreview = useMemo(
    () => construirBorradoresPlantilla(sector, { incluirSedesExternas: false }),
    [sector],
  );
  const calcularColapsadosDesdeNivel2 = (lista: GestorUnitBorrador[], nivelDesde: number = 2): Record<string, boolean> => {
    const mapa = new Map(lista.map((n) => [n.key, n]));
    const getNivel = (key: string): number => {
      let nivel = 1;
      let cur = mapa.get(key);
      const vistos = new Set<string>([key]);
      while (cur?.parentKey && mapa.has(cur.parentKey) && !vistos.has(cur.parentKey)) {
        vistos.add(cur.parentKey);
        nivel += 1;
        cur = mapa.get(cur.parentKey);
      }
      return nivel;
    };
    const res: Record<string, boolean> = {};
    lista.forEach((n) => {
      if (getNivel(n.key) >= nivelDesde && lista.some((h) => h.parentKey === n.key)) {
        res[n.key] = true;
      }
    });
    return res;
  };
  const [borradores, setBorradores] = useState<GestorUnitBorrador[]>(plantillaPreview);
  const [colapsadosBorrador, setColapsadosBorrador] = useState<Record<string, boolean>>(() =>
    calcularColapsadosDesdeNivel2(plantillaPreview, 2),
  );
  const [estructuraInicialAbierta, setEstructuraInicialAbierta] = useState<boolean>(false);
  const [replicarEstructuraSedes, setReplicarEstructuraSedes] = useState<boolean>(false);
  const [vinculoSedeArea, setVinculoSedeArea] = useState<Record<string, string>>({});
  const [areaGeneralSucursalesId, setAreaGeneralSucursalesId] = useState<string>('');
  const [areaGeneralColapsada, setAreaGeneralColapsada] = useState<boolean>(false);
  const [vinculosSedesAbierto, setVinculosSedesAbierto] = useState<boolean>(false);
  const [nuevaSucursalAreaMap, setNuevaSucursalAreaMap] = useState<Record<number, string>>({});
  const [tipoNuevaSedeMap, setTipoNuevaSedeMap] = useState<Record<number, 'sucursal' | 'anexo'>>({});
  const [padreNuevaSedeMap, setPadreNuevaSedeMap] = useState<Record<number, string>>({});
  const [areasLecturaAbiertas, setAreasLecturaAbiertas] = useState<boolean>(false);
  const [areasPropiasPorSede, setAreasPropiasPorSede] = useState<Record<string, number>>({});
  const [confirmandoPersonalizarSede, setConfirmandoPersonalizarSede] = useState<string | null>(null);
  const [personalizandoSede, setPersonalizandoSede] = useState<string | null>(null);
  const [tabEdicionSede, setTabEdicionSede] = useState<'ubicacion' | 'jerarquia'>('ubicacion');
  const [areasSedeEdit, setAreasSedeEdit] = useState<Array<{ id: string; parent_id: string | null; nombre: string; orden: number }>>([]);
  const [cargandoAreasSede, setCargandoAreasSede] = useState(false);
  const [aliasSedeEdits, setAliasSedeEdits] = useState<Record<string, string>>({});
  const [guardandoJerarquiaSede, setGuardandoJerarquiaSede] = useState(false);
  const [confirmandoReplicarTodas, setConfirmandoReplicarTodas] = useState(false);
  const [colapsadosUnidades, setColapsadosUnidades] = useState<Record<string, boolean>>({});
  const calcularColapsadosUnidadesDesdeNivel2 = (lista: typeof unidades, nivelDesde: number = 2): Record<string, boolean> => {
    const res: Record<string, boolean> = {};
    lista.forEach((u) => {
      if (u.nivel >= nivelDesde && lista.some((c) => c.parentUnitId === u.id)) {
        res[u.id] = true;
      }
    });
    return res;
  };
  const [aliasEdits, setAliasEdits] = useState<Record<string, string>>({});
  const [aliasUndoStack, setAliasUndoStack] = useState<Record<string, string>[]>([]);
  const [aliasRedoStack, setAliasRedoStack] = useState<Record<string, string>[]>([]);
  const aliasLastEditedIdRef = useRef<string | null>(null);
  const [confirmandoReinicio, setConfirmandoReinicio] = useState<boolean>(false);

  useEffect(() => {
    setBorradores(plantillaPreview);
    setColapsadosBorrador(calcularColapsadosDesdeNivel2(plantillaPreview, 2));
  }, [plantillaPreview]);
  const sedePrincipal = useMemo(() => sedes.find((s) => s.es_principal), [sedes]);
  const sedesExternas = useMemo(() => sedes.filter((s) => !s.es_principal), [sedes]);

  const sedeADatos = (s: SedeRow): DatosUbicacionSede => ({
    nombre: s.nombre || '',
    pais: s.pais || 'Perú',
    departamento: s.departamento || '',
    provincia: s.provincia || '',
    distrito: s.distrito || '',
    ubigeo: s.ubigeo || '',
    direccion: s.direccion || '',
    referencia: s.referencia_ubicacion || '',
    latitud: s.latitud == null ? '' : String(s.latitud),
    longitud: s.longitud == null ? '' : String(s.longitud),
  });

  const nuevaSedeVacia = (): DatosUbicacionSede => ({
    nombre: '',
    pais: 'Perú',
    departamento: '',
    provincia: '',
    distrito: '',
    ubigeo: '',
    direccion: '',
    referencia: '',
    latitud: '',
    longitud: '',
  });

  const aCoordenada = (valor: string): number | null => {
    if (!valor.trim()) return null;
    const numero = Number(valor);
    return Number.isFinite(numero) ? numero : null;
  };

  const guardarReplicacionEstructura = async (replicar: boolean) => {
    if (!supabase || !perfil?.tenantId) return { ok: false, error: 'No se detectó una empresa activa en tu sesión.' };
    const metadata = (configGestion?.metadata && typeof configGestion.metadata === 'object' ? configGestion.metadata : {}) as Record<string, unknown>;
    const base = configGestion
      ? {
          unidad_responsable_id: configGestion.unidad_responsable_id,
          alcance_asignacion_tareas: configGestion.alcance_asignacion_tareas,
          puede_dar_seguimiento: configGestion.puede_dar_seguimiento,
          puede_programar_reuniones: configGestion.puede_programar_reuniones,
          puede_gestionar_participantes: configGestion.puede_gestionar_participantes,
          puede_solicitar_informacion: configGestion.puede_solicitar_informacion,
          activo: configGestion.activo,
        }
      : {};
    const nextMeta = { ...metadata, replicar_estructura_sedes: replicar };
    const { error } = await supabase
      .from('gp_config_gestion_proyectos')
      .upsert({
        empresa_id: perfil.tenantId,
        ...base,
        metadata: nextMeta,
      }, { onConflict: 'empresa_id' });
    if (!error) {
      setConfigGestion((prev) => (prev ? { ...prev, metadata: nextMeta } : prev));
    }
    return error ? { ok: false, error: error.message } : { ok: true, error: '' };
  };

  const guardarVinculoSedeArea = async (mapa: Record<string, string>) => {
    if (!supabase || !perfil?.tenantId) return { ok: false, error: 'No se detectó una empresa activa en tu sesión.' };
    const metadata = (configGestion?.metadata && typeof configGestion.metadata === 'object' ? configGestion.metadata : {}) as Record<string, unknown>;
    const base = configGestion
      ? {
          unidad_responsable_id: configGestion.unidad_responsable_id,
          alcance_asignacion_tareas: configGestion.alcance_asignacion_tareas,
          puede_dar_seguimiento: configGestion.puede_dar_seguimiento,
          puede_programar_reuniones: configGestion.puede_programar_reuniones,
          puede_gestionar_participantes: configGestion.puede_gestionar_participantes,
          puede_solicitar_informacion: configGestion.puede_solicitar_informacion,
          activo: configGestion.activo,
        }
      : {};
    const limpio: Record<string, string> = {};
    Object.entries(mapa).forEach(([k, v]) => {
      if (v) limpio[k] = v;
    });
    const nextMeta = { ...metadata, vinculo_sede_area: limpio };
    const { error } = await supabase
      .from('gp_config_gestion_proyectos')
      .upsert({
        empresa_id: perfil.tenantId,
        ...base,
        metadata: nextMeta,
      }, { onConflict: 'empresa_id' });
    if (!error) {
      setConfigGestion((prev) => (prev ? { ...prev, metadata: nextMeta } : prev));
    }
    return error ? { ok: false, error: error.message } : { ok: true, error: '' };
  };

  const guardarAreaGeneralSucursales = async (areaId: string) => {
    if (!supabase || !perfil?.tenantId) return { ok: false, error: 'No se detectó una empresa activa en tu sesión.' };
    const metadata = (configGestion?.metadata && typeof configGestion.metadata === 'object' ? configGestion.metadata : {}) as Record<string, unknown>;
    const base = configGestion
      ? {
          unidad_responsable_id: configGestion.unidad_responsable_id,
          alcance_asignacion_tareas: configGestion.alcance_asignacion_tareas,
          puede_dar_seguimiento: configGestion.puede_dar_seguimiento,
          puede_programar_reuniones: configGestion.puede_programar_reuniones,
          puede_gestionar_participantes: configGestion.puede_gestionar_participantes,
          puede_solicitar_informacion: configGestion.puede_solicitar_informacion,
          activo: configGestion.activo,
        }
      : {};
    const nextMeta = { ...metadata, area_sucursales_id: areaId || null };
    const { error } = await supabase
      .from('gp_config_gestion_proyectos')
      .upsert({
        empresa_id: perfil.tenantId,
        ...base,
        metadata: nextMeta,
      }, { onConflict: 'empresa_id' });
    if (!error) {
      setConfigGestion((prev) => (prev ? { ...prev, metadata: nextMeta } : prev));
    }
    return error ? { ok: false, error: error.message } : { ok: true, error: '' };
  };

  const guardarConfiguracionSedes = async (modalidad: ModoSedes, cantidad: number) => {
    if (!supabase || !perfil?.tenantId) {
      return { ok: false, error: 'No se detectó una empresa activa en tu sesión.' };
    }
    const metadata = (configGestion?.metadata && typeof configGestion.metadata === 'object' ? configGestion.metadata : {}) as Record<string, unknown>;
    const base = configGestion
      ? {
          unidad_responsable_id: configGestion.unidad_responsable_id,
          alcance_asignacion_tareas: configGestion.alcance_asignacion_tareas,
          puede_dar_seguimiento: configGestion.puede_dar_seguimiento,
          puede_programar_reuniones: configGestion.puede_programar_reuniones,
          puede_gestionar_participantes: configGestion.puede_gestionar_participantes,
          puede_solicitar_informacion: configGestion.puede_solicitar_informacion,
          activo: configGestion.activo,
        }
      : {};
    const { error } = await supabase
      .from('gp_config_gestion_proyectos')
      .upsert({
        empresa_id: perfil.tenantId,
        ...base,
        metadata: { ...metadata, modalidad_sedes: modalidad, cantidad_sedes: cantidad },
      }, { onConflict: 'empresa_id' });
    return error ? { ok: false, error: error.message } : { ok: true, error: '' };
  };

  const handleSeleccionarModo = async (valor: ModoSedes) => {
    if (valor === 'sin_sede' && sedes.length > 0) {
      setPendingModoCritico('sin_sede');
      return;
    }
    if (valor === 'una' && sedesExternas.length > 0) {
      setPendingModoCritico('una');
      return;
    }
    setModoSedes(valor);
    if (valor === 'una') {
      setCantidadSedes('1');
      setRegistrandoExternas(false);
      return;
    }
    if (valor === 'varias') {
      const minimoReal = Math.max(2, (sedePrincipal ? 1 : 0) + sedesRaiz.length);
      setCantidadSedes((prev) => (Number(prev) < minimoReal ? String(minimoReal) : prev));
      setRegistrandoExternas(false);
      setMapaSedeCentralAbierto(false);
      setOmitirRegistroExternas(false);
      if (modoSedes !== 'varias') setCantidadGuardada(null);
      return;
    }
    const res = await guardarConfiguracionSedes(valor, 0);
    if (!res.ok) {
      setFeedback({ type: 'err', text: res.error });
      return;
    }
    setCantidadSedes('0');
    setCantidadGuardada(0);
    setRegistrandoExternas(false);
    setFeedback({ type: 'ok', text: 'Modalidad guardada.' });
    await cargarEstado();
  };

  const handleConfirmarModoCritico = async () => {
    if (!pendingModoCritico || !supabase || !perfil?.tenantId) return;
    const targetModo = pendingModoCritico;
    setSaving(true);
    setFeedback(null);
    try {
      if (targetModo === 'sin_sede') {
        const { error: delErr } = await supabase
          .from('gp_sedes')
          .delete()
          .eq('empresa_id', perfil.tenantId)
          .in('tipo_codigo', ['sede_principal', 'sucursal', 'sede_operativa', 'anexo']);
        if (delErr) {
          setFeedback({ type: 'err', text: `No se pudieron eliminar las sedes: ${delErr.message}` });
          return;
        }
        const res = await guardarConfiguracionSedes('sin_sede', 0);
        if (!res.ok) {
          setFeedback({ type: 'err', text: res.error });
          return;
        }
        setModoSedes('sin_sede');
        setCantidadSedes('0');
        setCantidadGuardada(0);
        setRegistrandoExternas(false);
        setPendingModoCritico(null);
        setFeedback({ type: 'ok', text: 'Modalidad "Sin sede física" guardada y sedes eliminadas.' });
        await cargarEstado();
        window.dispatchEvent(new CustomEvent('gp:organizacion-actualizada'));
        return;
      }

      if (targetModo === 'una') {
        const { error: delErr } = await supabase
          .from('gp_sedes')
          .delete()
          .eq('empresa_id', perfil.tenantId)
          .eq('es_principal', false)
          .in('tipo_codigo', ['sucursal', 'sede_operativa', 'anexo']);
        if (delErr) {
          setFeedback({ type: 'err', text: `No se pudieron eliminar las sucursales: ${delErr.message}` });
          return;
        }
        const res = await guardarConfiguracionSedes('una', 1);
        if (!res.ok) {
          setFeedback({ type: 'err', text: res.error });
          return;
        }
        setModoSedes('una');
        setCantidadSedes('1');
        setCantidadGuardada(1);
        setRegistrandoExternas(false);
        setPendingModoCritico(null);
        setFeedback({ type: 'ok', text: 'Modalidad "Sede única" guardada y sucursales eliminadas.' });
        await cargarEstado();
        window.dispatchEvent(new CustomEvent('gp:organizacion-actualizada'));
      }
    } finally {
      setSaving(false);
    }
  };

  const aplicarDatos = (sRes: any, gRes: any, jerarquia: any[]) => {
    const jerarquiaAreas = jerarquia.filter(
      (u) =>
        (u.sedeId ?? null) === null &&
        u.unitType !== 'sede_principal' && u.unitType !== 'sede_operativa' && u.unitType !== 'sucursal' && u.unitType !== 'anexo',
    );
    const numeracionMap = jerarquiaAreas.length > 0
      ? calcularNumeracion(aNodosJerarquia(jerarquiaAreas), fallbackInsercionDesde(jerarquiaAreas))
      : null;

    const comparadorRuta = (ra: string, rb: string) => {
      const pa = ra.split('.').map(Number);
      const pb = rb.split('.').map(Number);
      for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
        const diff = (pa[i] ?? 0) - (pb[i] ?? 0);
        if (diff !== 0) return diff;
      }
      return 0;
    };

    const filasUnidades: UnidadRow[] = jerarquiaAreas
      .map((u) => {
        const num = numeracionMap?.get(u.id);
        return {
          id: u.id,
          codigo_jerarquico: u.code || null,
          nombre_estandar: u.name,
          alias: null,
          nivel: num?.nivel ?? (u.parentUnitId ? 2 : 1),
          ruta: num?.ruta ?? '',
          parentUnitId: u.parentUnitId,
          unitType: u.unitType,
        };
      })
      .sort((a, b) => {
        if (a.ruta && b.ruta) return comparadorRuta(a.ruta, b.ruta);
        if (a.ruta) return -1;
        if (b.ruta) return 1;
        return 0;
      });

    setUnidades(filasUnidades);
    const meta = (gRes.data?.metadata && typeof gRes.data.metadata === 'object' ? gRes.data.metadata : {}) as Record<string, unknown>;
    const sectorMeta = meta.sector === 'privado' || meta.sector === 'publico' ? (meta.sector as PlantillaSector) : null;
    const sectorPlantilla = (jerarquiaAreas[0]?.metadata as { plantilla?: { origen?: string } } | undefined)?.plantilla?.origen;
    const sectorResuelto: PlantillaSector | null =
      sectorMeta ?? (sectorPlantilla === 'privado' || sectorPlantilla === 'publico' ? sectorPlantilla : null);
    if (sectorResuelto) {
      setSector(sectorResuelto);
    }
    if (!sRes.error && Array.isArray(sRes.data)) {
      const filas = sRes.data as SedeRow[];
      setSedes(filas);
      const principal = filas.find((s) => s.es_principal);
      if (principal) {
        setSedeCentral({
          nombre: principal.nombre,
          pais: principal.pais || 'Perú',
          departamento: principal.departamento || '',
          provincia: principal.provincia || '',
          distrito: principal.distrito || '',
          ubigeo: principal.ubigeo || '',
          direccion: principal.direccion || '',
          referencia: principal.referencia_ubicacion || '',
          latitud: principal.latitud != null ? String(principal.latitud) : '',
          longitud: principal.longitud != null ? String(principal.longitud) : '',
        });
      }
      const modalidadGuardada = (meta.modalidad_sedes as ModoSedes) || '';
      const cantidadDb = Number(meta.cantidad_sedes);
      const cantidadValida = Number.isFinite(cantidadDb) && cantidadDb >= 0;
      const cantidadEfectiva = cantidadValida ? Math.max(cantidadDb, filas.length) : filas.length;
      setModoSedes((prev) => prev || modalidadGuardada || (filas.length === 0 ? '' : filas.length === 1 ? 'una' : 'varias'));
      setCantidadSedes(String(cantidadEfectiva));
      setCantidadGuardada(cantidadEfectiva > 0 ? cantidadEfectiva : null);
      setReplicarEstructuraSedes(Boolean(meta.replicar_estructura_sedes));
      const areaGenId = typeof meta.area_sucursales_id === 'string' ? meta.area_sucursales_id : '';
      setAreaGeneralSucursalesId(areaGenId);
      setAreaGeneralColapsada(Boolean(areaGenId));
      setVinculoSedeArea(
        meta.vinculo_sede_area && typeof meta.vinculo_sede_area === 'object'
          ? (meta.vinculo_sede_area as Record<string, string>)
          : {},
      );
      setMapaSedeCentralAbierto(false);
      setOmitirRegistroExternas(false);
    }
    if (!gRes.error && gRes.data) {
      const g = gRes.data as ConfigGestionRow;
      setConfigGestion(g);
      setUnidadResponsableId(g.unidad_responsable_id || '');
      setAlcanceAsignacion(g.alcance_asignacion_tareas || 'ninguna');
      setPuedeDarSeguimiento(g.puede_dar_seguimiento !== false);
      setPuedeProgramarReuniones(g.puede_programar_reuniones !== false);
      setPuedeGestionarParticipantes(g.puede_gestionar_participantes !== false);
      setPuedeSolicitarInformacion(g.puede_solicitar_informacion !== false);
    }
  };

  const cargarAreasPropiasPorSede = async () => {
    if (!supabase || !perfil?.tenantId) return;
    const { data } = await supabase
      .from('gp_areas')
      .select('sede_id')
      .eq('empresa_id', perfil.tenantId)
      .not('sede_id', 'is', null)
      .limit(2000);
    const conteo: Record<string, number> = {};
    for (const fila of (data ?? []) as Array<{ sede_id: string | null }>) {
      if (fila.sede_id) conteo[fila.sede_id] = (conteo[fila.sede_id] ?? 0) + 1;
    }
    setAreasPropiasPorSede(conteo);
  };

  const cargarAreasDeSede = async (sedeId: string) => {
    if (!supabase || !perfil?.tenantId) return;
    setCargandoAreasSede(true);
    try {
      const { data } = await supabase
        .from('gp_areas')
        .select('id, parent_id, nombre, orden')
        .eq('empresa_id', perfil.tenantId)
        .eq('sede_id', sedeId)
        .order('orden', { ascending: true });
      const filas = (data ?? []).map((r: any) => ({
        id: String(r.id),
        parent_id: r.parent_id ? String(r.parent_id) : null,
        nombre: String(r.nombre || ''),
        orden: typeof r.orden === 'number' ? r.orden : 0,
      }));
      setAreasSedeEdit(filas);
      setAliasSedeEdits({});
    } finally {
      setCargandoAreasSede(false);
    }
  };

  const construirAreasVirtuales = () => {
    const excluidosIds = new Set(
      unidades
        .filter((u) => u.unitType === 'central' || /^(auditor[ií]a interna|[oó]rgano de control institucional)$/i.test(u.nombre_estandar.trim()))
        .map((u) => u.id),
    );
    const heredables = unidades.filter((u) => !excluidosIds.has(u.id));
    const listaBase = heredables.length > 0 ? heredables : unidades;
    const rootId = 'virtual-root';
    const resultado: Array<{ id: string; parent_id: string | null; nombre: string; orden: number }> = [
      { id: rootId, parent_id: null, nombre: nombreRaizSucursal(sector), orden: 1 },
    ];
    for (const u of listaBase) {
      const parentEfectivo = u.parentUnitId && !excluidosIds.has(u.parentUnitId) ? `virtual-${u.parentUnitId}` : rootId;
      resultado.push({
        id: `virtual-${u.id}`,
        parent_id: parentEfectivo,
        nombre: u.alias || u.nombre_estandar,
        orden: u.orden ?? 0,
      });
    }
    return resultado;
  };

  const handleGuardarNombresSede = async (sedeId: string) => {
    if (!supabase || !perfil?.tenantId) return;
    const listaActiva = areasSedeEdit.length > 0 ? areasSedeEdit : construirAreasVirtuales();
    const cambios = Object.entries(aliasSedeEdits).filter(([id, val]) => {
      const orig = listaActiva.find((a) => a.id === id);
      return orig && val.trim() !== '' && val.trim() !== orig.nombre;
    });
    if (cambios.length === 0) return;
    setGuardandoJerarquiaSede(true);
    try {
      let mapaIds = new Map<string, string>();
      if (areasSedeEdit.length === 0) {
        const conVinculo = Boolean(vinculoSedeArea[sedeId] ?? areaGeneralSucursalesId);
        await clonarAreasBaseASede({
          tenantId: perfil.tenantId,
          sedeId,
          sector,
          conVinculoMatriz: conVinculo,
        });
        const { data: nuevas } = await supabase
          .from('gp_areas')
          .select('id, nombre')
          .eq('empresa_id', perfil.tenantId)
          .eq('sede_id', sedeId);
        const filasNuevas = (nuevas ?? []) as Array<{ id: string; nombre: string }>;
        for (const [virtualId, _val] of cambios) {
          const origVirtual = listaActiva.find((a) => a.id === virtualId);
          const match = origVirtual ? filasNuevas.find((f) => f.nombre === origVirtual.nombre) : undefined;
          if (match) mapaIds.set(virtualId, String(match.id));
        }
      }
      for (const [id, nombre] of cambios) {
        const realId = mapaIds.get(id) ?? id;
        if (realId.startsWith('virtual-')) continue;
        await supabase
          .from('gp_areas')
          .update({ nombre: nombre.trim() })
          .eq('id', realId)
          .eq('empresa_id', perfil.tenantId)
          .eq('sede_id', sedeId);
      }
      await cargarAreasDeSede(sedeId);
      await cargarAreasPropiasPorSede();
      setFeedback({ type: 'ok', text: 'Nombres de áreas de la sucursal actualizados.' });
      window.dispatchEvent(new CustomEvent('gp:organizacion-actualizada'));
    } catch (e: any) {
      setFeedback({ type: 'err', text: e?.message || 'No se pudieron guardar los cambios.' });
    } finally {
      setGuardandoJerarquiaSede(false);
    }
  };

  const handleReplicarJerarquiaATodas = async (sedeOrigenId: string) => {
    if (!perfil?.tenantId) return;
    const destinos = sedesExternas
      .filter((x) => x.id !== sedeOrigenId && x.tipo_codigo !== 'anexo')
      .map((x) => x.id);
    if (destinos.length === 0) {
      setFeedback({ type: 'ok', text: 'No hay otras sucursales registradas a las cuales replicar.' });
      setConfirmandoReplicarTodas(false);
      return;
    }
    setGuardandoJerarquiaSede(true);
    try {
      if (areasSedeEdit.length === 0) {
        const conVinculo = Boolean(vinculoSedeArea[sedeOrigenId] ?? areaGeneralSucursalesId);
        await clonarAreasBaseASede({
          tenantId: perfil.tenantId,
          sedeId: sedeOrigenId,
          sector,
          conVinculoMatriz: conVinculo,
        });
        await cargarAreasDeSede(sedeOrigenId);
      }
      const res = await replicarAreasDeSedeATodas({
        tenantId: perfil.tenantId,
        sedeOrigenId,
        sedeDestinoIds: destinos,
      });
      setConfirmandoReplicarTodas(false);
      await cargarAreasPropiasPorSede();
      setFeedback({
        type: 'ok',
        text: `Jerarquía replicada a ${res.replicadas} ${res.replicadas === 1 ? 'sucursal' : 'sucursales'} sin alterar la Sede Principal.`,
      });
      window.dispatchEvent(new CustomEvent('gp:organizacion-actualizada'));
    } catch (e: any) {
      setFeedback({ type: 'err', text: e?.message || 'No se pudo replicar la jerarquía.' });
    } finally {
      setGuardandoJerarquiaSede(false);
    }
  };

  const abrirAltaAnexoPara = (padreSedeId: string) => {
    setRegistrandoExternas(true);
    setExternas([
      {
        nombre: '',
        pais: sedeCentral.pais || 'Perú',
        departamento: '',
        provincia: '',
        distrito: '',
        ubigeo: '',
        direccion: '',
        referencia: '',
        latitud: '',
        longitud: '',
      },
    ]);
    setTipoNuevaSedeMap({ 0: 'anexo' });
    setPadreNuevaSedeMap({ 0: padreSedeId });
  };

  const handlePersonalizarAreas = async (sede: SedeRow) => {
    if (!perfil?.tenantId) return;
    setPersonalizandoSede(sede.id);
    setFeedback(null);
    try {
      const conVinculo = Boolean(vinculoSedeArea[sede.id] ?? areaGeneralSucursalesId);
      const res = await clonarAreasBaseASede({
        tenantId: perfil.tenantId,
        sedeId: sede.id,
        sector,
        conVinculoMatriz: conVinculo,
      });
      setConfirmandoPersonalizarSede(null);
      await cargarAreasPropiasPorSede();
      if (sedeExternaEditId === sede.id) {
        await cargarAreasDeSede(sede.id);
      }
      setFeedback({
        type: 'ok',
        text: res.yaExistian
          ? `"${sede.nombre}" ya tenía áreas propias. No se copió nada.`
          : `Se copiaron ${res.insertadas} áreas de la matriz a "${sede.nombre}".`,
      });
      window.dispatchEvent(new CustomEvent('gp:organizacion-actualizada'));
    } catch (e: any) {
      setFeedback({ type: 'err', text: e?.message || 'No se pudieron copiar las áreas a la sede.' });
    } finally {
      setPersonalizandoSede(null);
    }
  };

  const cargarEstado = async (usarCache = false, aliveCheck: () => boolean = () => true) => {
    if (!supabase || !perfil?.tenantId) {
      if (aliveCheck()) setLoading(false);
      return;
    }
    const tenantId = perfil.tenantId;
    if (usarCache) {
      const cached = ORG_CACHE.get(tenantId);
      if (cached) {
        if (!aliveCheck()) return;
        aplicarDatos(cached.sRes, cached.gRes, cached.jerarquia);
        if (aliveCheck()) setLoading(false);
        return;
      }
    }
    if (!aliveCheck()) return;
    setLoading(true);
    try {
      const [sRes, gRes, jerarquia] = await Promise.all([
        supabase
          .from('gp_sedes')
          .select('id, nombre, tipo_codigo, es_principal, sede_padre_id, orden, pais, departamento, provincia, distrito, ubigeo, direccion, referencia_ubicacion, latitud, longitud')
          .eq('empresa_id', perfil.tenantId)
          .in('tipo_codigo', ['sede_principal', 'sucursal', 'sede_operativa', 'anexo'])
          .order('es_principal', { ascending: false })
          .order('orden', { ascending: true, nullsFirst: false })
          .order('created_at', { ascending: true })
          .order('nombre', { ascending: true })
          .limit(300),
        supabase
          .from('gp_config_gestion_proyectos')
          .select('id, unidad_responsable_id, alcance_asignacion_tareas, puede_dar_seguimiento, puede_programar_reuniones, puede_gestionar_participantes, puede_solicitar_informacion, activo, metadata')
          .eq('empresa_id', perfil.tenantId)
          .maybeSingle(),
        listarAreasParaJerarquia({ tenantId: perfil.tenantId }).catch(() => []),
      ]);
      if (!aliveCheck()) return;
      ORG_CACHE.set(tenantId, { sRes, gRes, jerarquia });
      aplicarDatos(sRes, gRes, jerarquia);
    } finally {
      if (aliveCheck()) setLoading(false);
    }
  };

  useEffect(() => {
    let alive = true;
    void cargarEstado(true, () => alive);
    return () => {
      alive = false;
    };
  }, [perfil?.tenantId]);

  useEffect(() => {
    void cargarAreasPropiasPorSede();
  }, [perfil?.tenantId]);

  const handlePrecargarPlantilla = async () => {
    if (!perfil?.tenantId) {
      setFeedback({ type: 'err', text: 'No se detectó una empresa activa en tu sesión.' });
      return;
    }
    setSaving(true);
    setFeedback(null);
    try {
      const res = await crearEstructuraDesdePlantilla({
        origen: sector,
        tenantId: perfil.tenantId,
        borradoresPersonalizados: borradores,
      });
      if (res && (res as any).ok === false) {
        setFeedback({ type: 'err', text: (res as any).error || 'No se pudo aplicar la estructura inicial.' });
      } else {
        if (supabase) {
          const metaPrev = (configGestion?.metadata && typeof configGestion.metadata === 'object' ? configGestion.metadata : {}) as Record<string, unknown>;
          const baseCfg = configGestion
            ? {
                unidad_responsable_id: configGestion.unidad_responsable_id,
                alcance_asignacion_tareas: configGestion.alcance_asignacion_tareas,
                puede_dar_seguimiento: configGestion.puede_dar_seguimiento,
                puede_programar_reuniones: configGestion.puede_programar_reuniones,
                puede_gestionar_participantes: configGestion.puede_gestionar_participantes,
                puede_solicitar_informacion: configGestion.puede_solicitar_informacion,
                activo: configGestion.activo,
              }
            : {};
          await supabase
            .from('gp_config_gestion_proyectos')
            .upsert({
              empresa_id: perfil.tenantId,
              ...baseCfg,
              metadata: { ...metaPrev, sector },
            }, { onConflict: 'empresa_id' });
        }
        setFeedback({
          type: 'ok',
          text: `Estructura de ${sector === 'publico' ? 'Sector Público' : 'Sector Privado'} creada correctamente.`,
        });
        setEditandoSector(false);
        setEditandoSedes(false);
        setEditandoGobernanza(false);
        setEditandoPaso4(false);
        await cargarEstado();
        window.dispatchEvent(new CustomEvent('gp:organizacion-actualizada'));
      }
    } catch (e: any) {
      setFeedback({ type: 'err', text: e?.message || 'Error al aplicar la estructura.' });
    } finally {
      setSaving(false);
    }
  };


  const handleReiniciarEstructura = async () => {
    if (!supabase || !perfil?.tenantId) return;
    setSaving(true);
    setFeedback(null);
    setConfirmandoReinicio(false);
    try {
      const { data: borradas, error: delErr } = await supabase
        .from('gp_areas')
        .delete()
        .eq('empresa_id', perfil.tenantId)
        .not('metadata->>origen_unit_type', 'is', null)
        .select('id');
      if (delErr) {
        setFeedback({ type: 'err', text: `No se pudo limpiar la estructura en Supabase: ${delErr.message}` });
        return;
      }
      if (!borradas || borradas.length === 0) {
        setFeedback({ type: 'err', text: 'Supabase no permitió eliminar las filas (revisa política DELETE/RLS en gp_sedes).' });
        return;
      }
      if (configGestion) {
        const metaActual = (configGestion.metadata && typeof configGestion.metadata === 'object' ? configGestion.metadata : {}) as Record<string, unknown>;
        const { sector: _s, area_sucursales_id: _a, vinculo_sede_area: _v, ...restoMeta } = metaActual;
        await supabase
          .from('gp_config_gestion_proyectos')
          .update({
            unidad_responsable_id: null,
            metadata: restoMeta,
          })
          .eq('empresa_id', perfil.tenantId);
      }
      setUnidades([]);
      setUnidadResponsableId('');
      setAreaGeneralSucursalesId('');
      setVinculoSedeArea({});
      setEditingId(null);
      setEditandoSector(true);
      setFeedback({ type: 'ok', text: 'Estructura anterior limpiada. Ahora selecciona tu sector y aplica la estructura inicial.' });
      await cargarEstado();
    } finally {
      setSaving(false);
    }
  };


  const handleAliasChange = (id: string, val: string) => {
    setAliasEdits((prev) => {
      if (aliasLastEditedIdRef.current !== id) {
        setAliasUndoStack((stack) => [...stack, prev]);
        setAliasRedoStack([]);
        aliasLastEditedIdRef.current = id;
      }
      return { ...prev, [id]: val };
    });
  };

  const handleUndoAlias = () => {
    setAliasUndoStack((stack) => {
      if (stack.length === 0) return stack;
      const previous = stack[stack.length - 1];
      setAliasRedoStack((redo) => [...redo, aliasEdits]);
      setAliasEdits(previous);
      aliasLastEditedIdRef.current = null;
      return stack.slice(0, -1);
    });
  };

  const handleRedoAlias = () => {
    setAliasRedoStack((stack) => {
      if (stack.length === 0) return stack;
      const next = stack[stack.length - 1];
      setAliasUndoStack((undo) => [...undo, aliasEdits]);
      setAliasEdits(next);
      aliasLastEditedIdRef.current = null;
      return stack.slice(0, -1);
    });
  };

  const handleGuardarAliasesLote = async () => {
    if (!supabase || !perfil?.tenantId) return;
    const vacios = Object.entries(aliasEdits).filter(([id, val]) => {
      return unidades.some((x) => x.id === id) && val.trim() === '';
    });
    if (vacios.length > 0) {
      setFeedback({ type: 'err', text: 'El nombre de cada área no puede quedar vacío.' });
      return;
    }
    const cambios = Object.entries(aliasEdits).filter(([id, val]) => {
      const u = unidades.find((x) => x.id === id);
      if (!u) return false;
      const actual = u.alias || u.nombre_estandar;
      return val.trim() !== actual;
    });
    if (cambios.length === 0) {
      setEditandoSector(false);
      return;
    }
    setSaving(true);
    setFeedback(null);
    try {
      const resultados = await Promise.all(
        cambios.map(([id, val]) =>
          supabase!
            .from('gp_areas')
            .update({ nombre: val.trim(), updated_at: new Date().toISOString() })
            .eq('id', id)
            .eq('empresa_id', perfil.tenantId!)
            .select('id'),
        ),
      );
      const err = resultados.find((r) => r.error)?.error;
      const sinActualizar = resultados.some((r) => !r.error && (!r.data || r.data.length === 0));
      if (err) {
        setFeedback({ type: 'err', text: err.message });
      } else if (sinActualizar) {
        setFeedback({ type: 'err', text: 'Supabase no confirmó la actualización de alguna área (revisa permisos RLS o existencia del registro).' });
      } else {
        setAliasEdits({});
        setAliasUndoStack([]);
        setAliasRedoStack([]);
        aliasLastEditedIdRef.current = null;
        setEditandoSector(false);
        setFeedback({ type: 'ok', text: 'Nombres de áreas actualizados.' });
        await cargarEstado();
        window.dispatchEvent(new CustomEvent('gp:organizacion-actualizada'));
      }
    } finally {
      setSaving(false);
    }
  };


  const handleGuardarGestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !perfil?.tenantId) {
      setFeedback({ type: 'err', text: 'No se detectó una empresa activa en tu sesión.' });
      return;
    }
    if (!unidadResponsableId) {
      setFeedback({ type: 'err', text: 'Selecciona el área encargada de dirigir los proyectos.' });
      return;
    }
    setGuardandoGestion(true);
    setFeedback(null);
    try {
      const { error } = await supabase
        .from('gp_config_gestion_proyectos')
        .upsert({
          empresa_id: perfil.tenantId,
          unidad_responsable_id: unidadResponsableId,
          alcance_asignacion_tareas: alcanceAsignacion,
          puede_dar_seguimiento: puedeDarSeguimiento,
          puede_programar_reuniones: puedeProgramarReuniones,
          puede_gestionar_participantes: puedeGestionarParticipantes,
          puede_solicitar_informacion: puedeSolicitarInformacion,
          activo: true,
        }, { onConflict: 'empresa_id' });
      if (error) {
        setFeedback({ type: 'err', text: error.message });
      } else {
        setFeedback({ type: 'ok', text: 'Área encargada y facultades guardadas.' });
        setEditandoSector(false);
        setEditandoSedes(false);
        setEditandoGobernanza(false);
        setEditandoPaso4(false);
        await cargarEstado();
        window.dispatchEvent(new CustomEvent('gp:organizacion-actualizada'));
      }
    } catch (err: any) {
      setFeedback({ type: 'err', text: err?.message || 'No se pudo guardar la configuración de gestión.' });
    } finally {
      setGuardandoGestion(false);
    }
  };

  const handleCrearSedeCentral = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !sedeCentral.nombre.trim()) return;
    if (!perfil?.tenantId) {
      setFeedback({ type: 'err', text: 'No se detectó una empresa activa en tu sesión.' });
      return;
    }
    const cantidad = parseInt(cantidadSedes, 10);
    const cantidadFinal = Number.isFinite(cantidad) && cantidad >= 1 ? cantidad : 1;
    setSaving(true);
    setFeedback(null);
    try {
      // En "central + externas" la cantidad ya se guardó en el paso anterior.
      const cantidadYaGuardada = modoSedes === 'varias' && cantidadGuardada === cantidadFinal;
      if (!cantidadYaGuardada) {
        const cfg = await guardarConfiguracionSedes(modoSedes, cantidadFinal);
        if (!cfg.ok) {
          setFeedback({ type: 'err', text: cfg.error });
          return;
        }
      }
      const datos = {
        nombre: sedeCentral.nombre.trim(),
        pais: sedeCentral.pais.trim() || null,
        departamento: sedeCentral.departamento.trim() || null,
        provincia: sedeCentral.provincia.trim() || null,
        distrito: sedeCentral.distrito.trim() || null,
        ubigeo: sedeCentral.ubigeo.trim() || null,
        direccion: sedeCentral.direccion.trim() || null,
        referencia_ubicacion: sedeCentral.referencia.trim() || null,
        latitud: aCoordenada(sedeCentral.latitud),
        longitud: aCoordenada(sedeCentral.longitud),
      };
      const { error } = sedePrincipal
        ? await supabase.from('gp_sedes').update(datos).eq('id', sedePrincipal.id)
        : await supabase.from('gp_sedes').insert({
            empresa_id: perfil.tenantId,
            ...datos,
            tipo_codigo: 'sede_principal',
            es_principal: true,
            activo: true,
          });
      if (error) {
        setFeedback({ type: 'err', text: error.message });
      } else {
        // Si cambió a "Sede única", eliminar las sucursales sobrantes de gp_sedes
        if (modoSedes === 'una' && sedesExternas.length > 0) {
          const { data: borradas, error: delErr } = await supabase
            .from('gp_sedes')
            .delete()
            .eq('empresa_id', perfil.tenantId)
            .eq('es_principal', false)
            .select('id');
          if (delErr) {
            setFeedback({ type: 'err', text: `Sede guardada, pero no se pudieron eliminar las sucursales: ${delErr.message}` });
            await cargarEstado();
            return;
          }
          if (!borradas || borradas.length === 0) {
            setFeedback({ type: 'err', text: 'Sede guardada, pero Supabase no permitió eliminar las sucursales (revisa política DELETE/RLS en gp_sedes).' });
            await cargarEstado();
            return;
          }
          setSedeExternaEditId(null);
          setSedeExternaDraft(null);
        }

        setCantidadSedes(String(cantidadFinal));
        setCantidadGuardada(cantidadFinal);
        setFeedback({ type: 'ok', text: sedePrincipal ? 'Sede Principal actualizada correctamente.' : 'Sede Principal registrada correctamente.' });
        setEditandoSector(false);
        setEditandoGobernanza(false);
        if (modoSedes === 'varias') {
          // Se pliega el mapa y queda a la vista la pregunta de las externas.
          setMapaSedeCentralAbierto(false);
          setOmitirRegistroExternas(false);
        } else {
          setEditandoSedes(false);
        }
        await cargarEstado();
        window.dispatchEvent(new CustomEvent('gp:organizacion-actualizada'));
      }
    } finally {
      setSaving(false);
    }
  };


  const handleGuardarCantidad = async (registrarAhora: boolean) => {
    const cantidad = parseInt(cantidadSedes, 10);
    if (!Number.isFinite(cantidad) || cantidad < 1) {
      setFeedback({ type: 'err', text: 'Indica la cantidad de sedes.' });
      return;
    }
    if (modoSedes === 'varias' && cantidad < 2) {
      setFeedback({ type: 'err', text: 'En "Múltiples sedes" indica al menos 2 sedes.' });
      return;
    }
    const modalidadFinal: ModoSedes = modoSedes === 'varias' ? 'varias' : cantidad === 1 ? 'una' : 'varias';
    setSaving(true);
    setFeedback(null);
    try {
      const cfg = await guardarConfiguracionSedes(modalidadFinal, cantidad);
      if (!cfg.ok) {
        setFeedback({ type: 'err', text: cfg.error });
        return;
      }
      setModoSedes(modalidadFinal);
      setCantidadSedes(String(cantidad));
      setCantidadGuardada(cantidad);
      setOmitirRegistroExternas(false);
      if (registrarAhora) {
        const totalNivel1 = (sedePrincipal ? 1 : 0) + sedesRaiz.length;
        setRegistrandoExternas(true);
        setExternas((prev) =>
          prev.length
            ? prev
            : MOSTRAR_CONTADOR_SEDES
              ? Array.from({ length: Math.max(1, cantidad - totalNivel1) }, nuevaSedeVacia)
              : [nuevaSedeVacia()],
        );
        setSucursalActivaIdx(0);
      } else {
        setRegistrandoExternas(false);
        setFeedback({ type: 'ok', text: 'Cantidad de sedes guardada.' });
      }
    } finally {
      setSaving(false);
    }
  };


  const handleContinuarDespues = () => {
    setOmitirRegistroExternas(true);
    setRegistrandoExternas(false);
    setFeedback({ type: 'ok', text: 'Podrás registrar las sucursales cuando lo necesites.' });
  };

  const handleGuardarSedesExternas = (e: React.FormEvent) => {
    e.preventDefault();
    const validas = externas
      .map((s, origIdx) => ({ s, origIdx }))
      .filter(({ s }) => s.nombre.trim());
    if (validas.length === 0) {
      setFeedback({ type: 'err', text: 'Indica el nombre de las sucursales.' });
      return;
    }
    const anexoSinPadre = externas.find((s, i) => s.nombre.trim() && tipoNuevaSedeMap[i] === 'anexo' && !padreNuevaSedeMap[i]);
    if (anexoSinPadre) {
      setFeedback({ type: 'err', text: 'Indica de qué sede cuelga el anexo.' });
      return;
    }
    const baseOrden = sedesRaiz.length;
    const nuevas: SedeRow[] = validas.map(({ s, origIdx }, idx) => ({
      id: `tmp-${Date.now()}-${idx}`,
      nombre: s.nombre.trim(),
      tipo_codigo: tipoNuevaSedeMap[origIdx] === 'anexo' ? 'anexo' : 'sucursal',
      es_principal: false,
      sede_padre_id: tipoNuevaSedeMap[origIdx] === 'anexo' ? (padreNuevaSedeMap[origIdx] || null) : null,
      orden: tipoNuevaSedeMap[origIdx] === 'anexo' ? null : baseOrden + idx + 1,
      pais: s.pais.trim() || null,
      departamento: s.departamento.trim() || null,
      provincia: s.provincia.trim() || null,
      distrito: s.distrito.trim() || null,
      ubigeo: s.ubigeo.trim() || null,
      direccion: s.direccion.trim() || null,
      referencia_ubicacion: s.referencia.trim() || null,
      latitud: aCoordenada(s.latitud),
      longitud: aCoordenada(s.longitud),
    }));
    setOrderUndoStack((prev) => [...prev.slice(-19), sedes]);
    setOrderRedoStack([]);
    setSedes((prev) => [...prev, ...nuevas]);
    const vinculosExtra: Record<string, string> = {};
    let idxValida = 0;
    externas.forEach((orig, origIdx) => {
      if (!orig.nombre.trim()) return;
      const areaId = nuevaSucursalAreaMap[origIdx];
      const tmpSede = nuevas[idxValida];
      if (areaId && tmpSede) vinculosExtra[tmpSede.id] = areaId;
      idxValida += 1;
    });
    if (Object.keys(vinculosExtra).length > 0) {
      setVinculoSedeArea((prev) => ({ ...prev, ...vinculosExtra }));
    }
    setNuevaSucursalAreaMap({});
    const nuevoTotal = (sedePrincipal ? 1 : 0) + sedesRaiz.length + nuevas.length;
    setCantidadSedes(String(nuevoTotal));
    setRegistrandoExternas(false);
    setExternas([]);
    setTipoNuevaSedeMap({});
    setPadreNuevaSedeMap({});
    setFeedback({ type: 'ok', text: 'Sucursal agregada al borrador. Pulsa Guardar arriba para confirmar en Supabase.' });
  };

  const handleActualizarSedeExterna = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sedeExternaEditId || !sedeExternaDraft?.nombre.trim()) {
      setFeedback({ type: 'err', text: 'Indica el nombre de la sucursal.' });
      return;
    }
    setOrderUndoStack((prev) => [...prev.slice(-19), sedes]);
    setOrderRedoStack([]);
    setSedes((prev) =>
      prev.map((s) =>
        s.id === sedeExternaEditId
          ? {
              ...s,
              nombre: sedeExternaDraft.nombre.trim(),
              pais: sedeExternaDraft.pais.trim() || null,
              departamento: sedeExternaDraft.departamento.trim() || null,
              provincia: sedeExternaDraft.provincia.trim() || null,
              distrito: sedeExternaDraft.distrito.trim() || null,
              ubigeo: sedeExternaDraft.ubigeo.trim() || null,
              direccion: sedeExternaDraft.direccion.trim() || null,
              referencia_ubicacion: sedeExternaDraft.referencia.trim() || null,
              latitud: aCoordenada(sedeExternaDraft.latitud),
              longitud: aCoordenada(sedeExternaDraft.longitud),
            }
          : s,
      ),
    );
    if (!sedeExternaEditId.startsWith('tmp-')) {
      setDirtyUpdatedSedeIds((prev) => new Set(prev).add(sedeExternaEditId));
    }
    setSedeExternaEditId(null);
    setSedeExternaDraft(null);
    setFeedback({ type: 'ok', text: 'Cambios en borrador. Pulsa Guardar arriba para confirmar en Supabase.' });
  };

  const handleGuardarTodoPaso1 = async () => {
    if (!supabase || !perfil?.tenantId) {
      setFeedback({ type: 'err', text: 'No se detectó una empresa activa en tu sesión.' });
      return;
    }
    setSaving(true);
    setFeedback(null);
    try {
      const raizActual = sedes.filter((s) => !s.es_principal && !s.sede_padre_id);
      const existentesSinOrden = raizActual.filter((s) => !s.id.startsWith('tmp-') && s.orden == null);
      if (existentesSinOrden.length > 0 || dirtyOrderSedes) {
        await Promise.all(
          raizActual
            .filter((s) => !s.id.startsWith('tmp-'))
            .map((s, i) =>
              supabase!
                .from('gp_sedes')
                .update({ orden: i + 1 })
                .eq('id', s.id)
                .eq('empresa_id', perfil.tenantId!),
            ),
        );
      }

      const nuevas = raizActual.filter((s) => s.id.startsWith('tmp-'));
      if (nuevas.length > 0) {
        const filasInsert = nuevas.map((s) => {
          const pos = raizActual.findIndex((r) => r.id === s.id);
          return {
            empresa_id: perfil.tenantId!,
            nombre: s.nombre,
            tipo_codigo: s.tipo_codigo || 'sucursal',
            es_principal: false,
            orden: pos >= 0 ? pos + 1 : s.orden ?? 1,
            pais: s.pais,
            departamento: s.departamento,
            provincia: s.provincia,
            distrito: s.distrito,
            ubigeo: s.ubigeo,
            direccion: s.direccion,
            referencia_ubicacion: s.referencia_ubicacion,
            latitud: s.latitud,
            longitud: s.longitud,
            activo: true,
          };
        });
        const { data: insData, error: insErr } = await supabase.from('gp_sedes').insert(filasInsert).select('id');
        if (insErr) {
          setFeedback({ type: 'err', text: insErr.message });
          return;
        }
        if (Array.isArray(insData) && insData.length > 0) {
          let huboRemapeo = false;
          const mapaActualizado = { ...vinculoSedeArea };
          nuevas.forEach((s, idx) => {
            const areaId = mapaActualizado[s.id];
            const realId = (insData[idx] as { id?: string } | undefined)?.id;
            if (areaId) {
              delete mapaActualizado[s.id];
              if (realId) mapaActualizado[realId] = areaId;
              huboRemapeo = true;
            }
          });
          if (huboRemapeo) {
            setVinculoSedeArea(mapaActualizado);
            await guardarVinculoSedeArea(mapaActualizado);
          }
        }
      }

      const nuevosAnexos = sedes.filter((s) => s.id.startsWith('tmp-') && s.sede_padre_id);
      if (nuevosAnexos.length > 0) {
        const filasAnexos = nuevosAnexos.map((s, i) => ({
          empresa_id: perfil.tenantId!,
          nombre: s.nombre,
          tipo_codigo: s.tipo_codigo || 'anexo',
          es_principal: false,
          sede_padre_id: s.sede_padre_id,
          orden: i + 1,
          pais: s.pais,
          departamento: s.departamento,
          provincia: s.provincia,
          distrito: s.distrito,
          ubigeo: s.ubigeo,
          direccion: s.direccion,
          referencia_ubicacion: s.referencia_ubicacion,
          latitud: s.latitud,
          longitud: s.longitud,
          activo: true,
        }));
        const { error: errAnexos } = await supabase.from('gp_sedes').insert(filasAnexos);
        if (errAnexos) {
          setFeedback({ type: 'err', text: errAnexos.message });
          return;
        }
      }

      if (dirtyUpdatedSedeIds.size > 0) {
        const porActualizar = sedes.filter((s) => dirtyUpdatedSedeIds.has(s.id) && !s.id.startsWith('tmp-'));
        const results = await Promise.all(
          porActualizar.map((s) =>
            supabase!
              .from('gp_sedes')
              .update({
                nombre: s.nombre,
                pais: s.pais,
                departamento: s.departamento,
                provincia: s.provincia,
                distrito: s.distrito,
                ubigeo: s.ubigeo,
                direccion: s.direccion,
                referencia_ubicacion: s.referencia_ubicacion,
                latitud: s.latitud,
                longitud: s.longitud,
              })
              .eq('id', s.id)
              .eq('empresa_id', perfil.tenantId!),
          ),
        );
        const firstErr = results.find((r) => r.error)?.error;
        if (firstErr) {
          setFeedback({ type: 'err', text: firstErr.message });
          return;
        }
      }

      const cantidadNum = Math.max(1, parseInt(cantidadSedes, 10) || raizActual.length + (sedePrincipal ? 1 : 0));
      if (modoSedes && (cantidadGuardada === null || cantidadNum !== cantidadGuardada)) {
        const cfg = await guardarConfiguracionSedes(modoSedes, cantidadNum);
        if (!cfg.ok) {
          setFeedback({ type: 'err', text: cfg.error });
          return;
        }
        setCantidadGuardada(cantidadNum);
      }

      setOrderUndoStack([]);
      setOrderRedoStack([]);
      setDirtyOrderSedes(false);
      setDirtyUpdatedSedeIds(new Set());
      setEditandoSedes(false);
      setRegistrandoExternas(false);
      setExternas([]);
      setSedeExternaEditId(null);
      setSedeExternaDraft(null);
      setFeedback({ type: 'ok', text: 'Cambios de sedes guardados en Supabase.' });
      await cargarEstado();
      window.dispatchEvent(new CustomEvent('gp:organizacion-actualizada'));
    } finally {
      setSaving(false);
    }
  };

  const handleReordenarSedeA = (sedeId: string, targetIdx: number) => {
    const idx = sedesRaiz.findIndex((s) => s.id === sedeId);
    if (idx < 0 || targetIdx < 0 || targetIdx >= sedesRaiz.length || idx === targetIdx) return;
    setOrderUndoStack((prev) => [...prev.slice(-19), sedes]);
    setOrderRedoStack([]);
    const reorderedRaiz = [...sedesRaiz];
    const [moved] = reorderedRaiz.splice(idx, 1);
    reorderedRaiz.splice(targetIdx, 0, moved);
    const ordenMap = new Map(reorderedRaiz.map((s, i) => [s.id, i + 1]));
    const nextSedes = [
      ...sedes.filter((s) => s.es_principal),
      ...reorderedRaiz.map((s) => ({ ...s, orden: ordenMap.get(s.id) ?? s.orden })),
      ...sedes.filter((s) => !s.es_principal && Boolean(s.sede_padre_id)),
    ];
    setSedes(nextSedes);
    setDirtyOrderSedes(true);
  };

  const handleUndoOrdenSedes = () => {
    if (orderUndoStack.length === 0) return;
    const previous = orderUndoStack[orderUndoStack.length - 1];
    setOrderUndoStack((prev) => prev.slice(0, -1));
    setOrderRedoStack((prev) => [...prev, sedes]);
    setSedes(previous);
    setDirtyOrderSedes(true);
  };

  const handleRedoOrdenSedes = () => {
    if (orderRedoStack.length === 0) return;
    const next = orderRedoStack[orderRedoStack.length - 1];
    setOrderRedoStack((prev) => prev.slice(0, -1));
    setOrderUndoStack((prev) => [...prev, sedes]);
    setSedes(next);
    setDirtyOrderSedes(true);
  };

  const handleEliminarSede = async (sede: SedeRow) => {
    if (sede.id.startsWith('tmp-')) {
      setOrderUndoStack((prev) => [...prev.slice(-19), sedes]);
      setOrderRedoStack([]);
      setSedes((prev) => prev.filter((s) => s.id !== sede.id));
      setConfirmDeleteSedeId(null);
      setFeedback({ type: 'ok', text: `Sede "${sede.nombre}" retirada del borrador.` });
      return;
    }
    if (!supabase || !perfil?.tenantId) return;
    if (sede.es_principal) {
      setFeedback({ type: 'err', text: 'La Sede Principal no puede eliminarse.' });
      setConfirmDeleteSedeId(null);
      return;
    }
    const hijos = hijosPorSede.get(sede.id) ?? [];
    if (hijos.length > 0) {
      setFeedback({ type: 'err', text: `No puedes eliminar "${sede.nombre}" porque tiene ${hijos.length} anexo(s) asociados.` });
      setConfirmDeleteSedeId(null);
      return;
    }
    setSaving(true);
    setFeedback(null);
    try {
      const { error } = await supabase
        .from('gp_sedes')
        .delete()
        .eq('id', sede.id)
        .eq('empresa_id', perfil.tenantId);
      if (error) {
        setFeedback({ type: 'err', text: error.message });
      } else {
        setConfirmDeleteSedeId(null);
        setFeedback({ type: 'ok', text: `Sede "${sede.nombre}" eliminada.` });
        await cargarEstado();
        window.dispatchEvent(new CustomEvent('gp:organizacion-actualizada'));
      }
    } finally {
      setSaving(false);
    }
  };


  useEffect(() => {
    if (loading) return;
    const falta = modoSedes !== 'sin_sede' && !sedePrincipal && (modoSedes === 'una' || modoSedes === 'varias' || sedes.length > 0);
    onSedePrincipalStatusChange?.(falta);
  }, [loading, modoSedes, sedePrincipal, sedes.length, onSedePrincipalStatusChange]);

  const { sedesRaiz, hijosPorSede } = useMemo(() => {
    const idsExternos = new Set(sedesExternas.map((s) => s.id));
    const map = new Map<string, SedeRow[]>();
    const raices: SedeRow[] = [];
    for (const s of sedesExternas) {
      if (s.sede_padre_id && idsExternos.has(s.sede_padre_id)) {
        const arr = map.get(s.sede_padre_id) ?? [];
        arr.push(s);
        map.set(s.sede_padre_id, arr);
      } else {
        raices.push(s);
      }
    }
    return { sedesRaiz: raices, hijosPorSede: map };
  }, [sedesExternas]);

  const deptosDisponibles = useMemo(
    () => Array.from(new Set(sedesExternas.map((s) => (s.departamento || '').trim()).filter(Boolean))).sort((a, b) => a.localeCompare(b, 'es')),
    [sedesExternas],
  );

  const distritosDisponibles = useMemo(
    () =>
      Array.from(
        new Set(
          sedesExternas
            .filter((s) => !filtroSedeDepto || (s.departamento || '').trim() === filtroSedeDepto)
            .map((s) => (s.distrito || '').trim())
            .filter(Boolean),
        ),
      ).sort((a, b) => a.localeCompare(b, 'es')),
    [sedesExternas, filtroSedeDepto],
  );

  const hayFiltroSedeActivo = Boolean(filtroSedeTexto.trim() || filtroSedeDepto || filtroSedeDistrito);

  const coincideSede = (s: SedeRow): boolean => {
    if (filtroSedeDepto && (s.departamento || '').trim() !== filtroSedeDepto) return false;
    if (filtroSedeDistrito && (s.distrito || '').trim() !== filtroSedeDistrito) return false;
    const q = filtroSedeTexto.trim().toLowerCase();
    if (!q) return true;
    const texto = [s.nombre, s.departamento, s.provincia, s.distrito, s.direccion, s.referencia_ubicacion]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return texto.includes(q);
  };

  const tieneDescendienteCoincidente = (id: string): boolean => {
    const hijos = hijosPorSede.get(id) ?? [];
    return hijos.some((h) => coincideSede(h) || tieneDescendienteCoincidente(h.id));
  };

  const sedesRaizFiltradas = useMemo(() => {
    if (!hayFiltroSedeActivo) return sedesRaiz;
    return sedesRaiz.filter((r) => coincideSede(r) || tieneDescendienteCoincidente(r.id));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sedesRaiz, hijosPorSede, filtroSedeTexto, filtroSedeDepto, filtroSedeDistrito]);

  const sedesRaizVisibles = hayFiltroSedeActivo
    ? sedesRaizFiltradas
    : sedesRaizFiltradas.slice(0, limiteSedesVisibles);

  const renderBarraFiltroSedes = () => {
    if (sedesRaiz.length <= 4) return null;
    return (
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center', marginTop: '4px', width: '100%', maxWidth: '100%', boxSizing: 'border-box' }}>
        <div style={{ position: 'relative', flex: '1 1 200px', minWidth: 0 }}>
          <Search size={14} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
          <input
            type="text"
            value={filtroSedeTexto}
            onChange={(e) => setFiltroSedeTexto(e.target.value)}
            placeholder="Buscar sede, región, distrito o dirección..."
            style={{ width: '100%', height: '36px', padding: '0 10px 0 32px', boxSizing: 'border-box', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#ffffff', fontSize: '12.5px', color: '#0f172a' }}
          />
        </div>
        {deptosDisponibles.length > 1 && (
          <div style={{ flex: '0 1 180px', minWidth: '130px', maxWidth: '100%' }}>
            <SelectEstilizado
              value={filtroSedeDepto}
              placeholder="Todos los departamentos"
              options={[{ value: '', label: 'Todos los departamentos' }, ...deptosDisponibles.map((d) => ({ value: d, label: d }))]}
              onChange={(val) => {
                setFiltroSedeDepto(val);
                setFiltroSedeDistrito('');
              }}
            />
          </div>
        )}
        {distritosDisponibles.length > 1 && (
          <div style={{ flex: '0 1 175px', minWidth: '130px', maxWidth: '100%' }}>
            <SelectEstilizado
              value={filtroSedeDistrito}
              placeholder="Todos los distritos"
              options={[{ value: '', label: 'Todos los distritos' }, ...distritosDisponibles.map((d) => ({ value: d, label: d }))]}
              onChange={(val) => setFiltroSedeDistrito(val)}
            />
          </div>
        )}
        {hayFiltroSedeActivo && (
          <button
            type="button"
            onClick={() => {
              setFiltroSedeTexto('');
              setFiltroSedeDepto('');
              setFiltroSedeDistrito('');
            }}
            style={{ height: '36px', padding: '0 12px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#ffffff', color: '#475569', fontSize: '12px', fontWeight: 500, cursor: 'pointer' }}
          >
            Limpiar
          </button>
        )}
      </div>
    );
  };

  const renderPaginadorSedes = () => {
    const restantes = sedesRaizFiltradas.length - sedesRaizVisibles.length;
    if (restantes <= 0) return null;
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', paddingTop: '4px', flexWrap: 'wrap' }}>
        <span style={{ fontSize: '12px', color: '#64748b' }}>
          Mostrando {sedesRaizVisibles.length} de {sedesRaizFiltradas.length} sedes principales de nivel 1
        </span>
        <div style={{ display: 'inline-flex', gap: '8px' }}>
          <button
            type="button"
            onClick={() => setLimiteSedesVisibles((n) => n + 10)}
            style={{ padding: '6px 12px', borderRadius: '7px', border: '1px solid #cbd5e1', background: '#ffffff', color: '#0f172a', fontSize: '12px', fontWeight: 500, cursor: 'pointer' }}
          >
            Mostrar más ({Math.min(10, restantes)})
          </button>
          <button
            type="button"
            onClick={() => setLimiteSedesVisibles(sedesRaizFiltradas.length)}
            style={{ padding: '6px 12px', borderRadius: '7px', border: '1px solid #cbd5e1', background: '#f8fafc', color: '#475569', fontSize: '12px', fontWeight: 500, cursor: 'pointer' }}
          >
            Ver todas ({sedesRaizFiltradas.length})
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="cards-grid">
      {feedback && (
        <div style={{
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
        }}>
          {feedback.type === 'ok' ? (
            <CheckCircle2 size={16} color="#00b96b" />
          ) : (
            <ShieldAlert size={16} color="#dc2626" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Bloque 2: Paso 2: sector público / privado */}
      {!effectiveLoading && (
        <div className="cfg-card" style={{ gridColumn: '1 / -1' }}>
          <div
          className="card-header"
          style={{
            position: 'sticky',
            top: 0,
            zIndex: 10,
            background: '#ffffff',
            borderBottom: '1px solid #f1f5f9',
          }}
        >
            <div className="card-icon" style={{ background: '#eff6ff', color: '#2563eb' }}>
              <Landmark size={18} />
            </div>
            <div style={{ flex: 1 }}>
              <h2>Paso 1 · Sector Institucional y Estructura</h2>
              <p>Selecciona el sector de tu institución y personaliza el nombre de cada área cuando lo necesites.</p>
            </div>
            {unidades.length > 0 && (
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', flexShrink: 0, flexWrap: 'wrap' }}>
                {editandoSector && (
                  <SaveHistoryToolbar
                    canUndo={aliasUndoStack.length > 0}
                    canRedo={aliasRedoStack.length > 0}
                    onUndo={handleUndoAlias}
                    onRedo={handleRedoAlias}
                    showSave={true}
                    pendingCount={Object.entries(aliasEdits).filter(([id, val]) => {
                      const u = unidades.find((x) => x.id === id);
                      if (!u) return false;
                      const actual = u.alias || u.nombre_estandar;
                      return val.trim() !== '' && val.trim() !== actual;
                    }).length}
                    isSaving={saving}
                    onSave={() => void handleGuardarAliasesLote()}
                    saveTooltip="Guardar cambios de nombres de áreas"
                  />
                )}
                <button
                  type="button"
                  onClick={() => {
                    setAliasEdits({});
                    setAliasUndoStack([]);
                    setAliasRedoStack([]);
                    aliasLastEditedIdRef.current = null;
                    setConfirmandoReinicio(false);
                    if (!editandoSector) {
                      setColapsadosUnidades(calcularColapsadosUnidadesDesdeNivel2(unidades, sector === 'privado' ? 4 : 2));
                    }
                    setEditandoSector((v) => !v);
                  }}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '6px 12px',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    background: '#ffffff',
                    color: '#0f172a',
                    fontSize: '12.5px',
                    fontWeight: 500,
                    cursor: 'pointer',
                    flexShrink: 0,
                  }}
                >
                  {editandoSector ? <X size={13} /> : <Pencil size={13} />}
                  <span>{editandoSector ? 'Cerrar' : 'Editar'}</span>
                </button>
              </div>
            )}
          </div>

          {unidades.length > 0 && !editandoSector ? (
            <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div style={{ padding: '10px 12px', borderRadius: '8px', background: '#f8fafc', border: '1px solid #e2e8f0', fontSize: '13.5px', color: '#334155', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                <div>
                  <span style={{ color: '#64748b' }}>Sector configurado: </span>
                  <span style={{ color: '#0f172a', fontWeight: 600 }}>
                    {sector === 'publico' ? 'Sector Público' : 'Sector Privado'}
                  </span>
                  <span style={{ color: '#64748b' }}> · {unidades.length} áreas registradas</span>
                  {(modoSedes === 'varias' || sedesExternas.length > 0) && replicarEstructuraSedes && (
                    <span style={{ color: '#0369a1', fontWeight: 500 }}>
                      {' '}· Aplicada a todas las sedes (1 principal + {sedesExternas.length} {sedesExternas.length === 1 ? 'sucursal' : 'sucursales'})
                    </span>
                  )}
                  {(modoSedes === 'varias' || sedesExternas.length > 0) && Object.keys(vinculoSedeArea).length > 0 && (
                    <span style={{ color: '#0369a1', fontWeight: 500 }}>
                      {' '}· {Object.keys(vinculoSedeArea).length} {Object.keys(vinculoSedeArea).length === 1 ? 'sucursal vinculada' : 'sucursales vinculadas'} a área
                    </span>
                  )}
                </div>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '3px 10px', borderRadius: '999px', background: '#ecfdf5', border: '1px solid #a7f3d0', fontSize: '12px', color: '#059669', fontWeight: 600 }}>
                  <CheckCircle2 size={13} />
                  <span>Guardado</span>
                </span>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (!areasLecturaAbiertas) {
                    setColapsadosUnidades(calcularColapsadosUnidadesDesdeNivel2(unidades, sector === 'privado' ? 4 : 2));
                  }
                  setAreasLecturaAbiertas((prev) => !prev);
                }}
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  borderRadius: '8px',
                  background: areasLecturaAbiertas ? '#f8fafc' : '#ffffff',
                  border: '1px solid #e2e8f0',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px' }}>
                  <ChevronRight
                    size={15}
                    color="#64748b"
                    style={{
                      flexShrink: 0,
                      transform: areasLecturaAbiertas ? 'rotate(90deg)' : 'none',
                      transition: 'transform 0.15s ease',
                    }}
                  />
                  <Landmark size={15} color="#2563eb" style={{ flexShrink: 0 }} />
                  <span style={{ color: '#0f172a', fontWeight: 600 }}>Áreas registradas</span>
                  <span
                    style={{
                      fontSize: '12px',
                      fontWeight: 600,
                      color: '#475569',
                      background: '#f1f5f9',
                      border: '1px solid #e2e8f0',
                      borderRadius: '999px',
                      padding: '1px 8px',
                    }}
                  >
                    {unidades.length}
                  </span>
                </div>
                <span style={{ fontSize: '12.5px', fontWeight: 600, color: '#2563eb' }}>
                  {areasLecturaAbiertas ? 'Ocultar' : 'Ver'}
                </span>
              </button>

              {areasLecturaAbiertas && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', padding: '12px', borderRadius: '10px', background: '#f8fafc', border: '1px solid #e2e8f0' }}>
                  {(() => {
                    const nodosLectura: Array<{ u: (typeof unidades)[number]; tieneHijos: boolean }> = [];
                    const idsSet = new Set(unidades.map((u) => u.id));
                    const visitarLectura = (parentId: string | null) => {
                      const hijos = unidades.filter((u) => (u.parentUnitId && idsSet.has(u.parentUnitId) ? u.parentUnitId : null) === parentId);
                      hijos.forEach((u) => {
                        const tieneHijos = unidades.some((c) => c.parentUnitId === u.id);
                        nodosLectura.push({ u, tieneHijos });
                        if (tieneHijos && !colapsadosUnidades[u.id]) {
                          visitarLectura(u.id);
                        }
                      });
                    };
                    visitarLectura(null);
                    return nodosLectura.map(({ u, tieneHijos }) => {
                      const esRaiz = u.nivel === 1;
                      const indent = Math.max(0, (u.nivel - 1) * 20);
                      const colapsado = Boolean(colapsadosUnidades[u.id]);
                      return (
                        <div
                          key={u.id}
                          style={{
                            marginLeft: `${indent}px`,
                            display: 'flex',
                            alignItems: 'center',
                            gap: '10px',
                            padding: esRaiz ? '8px 12px' : '7px 10px',
                            borderRadius: '8px',
                            border: `1px solid ${esRaiz ? '#bfdbfe' : '#e2e8f0'}`,
                            background: esRaiz ? '#eff6ff' : '#ffffff',
                            fontSize: '13.5px',
                          }}
                        >
                          {tieneHijos ? (
                            <button
                              type="button"
                              onClick={() => setColapsadosUnidades((prev) => ({ ...prev, [u.id]: !prev[u.id] }))}
                              title={colapsado ? 'Expandir subáreas' : 'Colapsar subáreas'}
                              style={{ padding: '2px', border: 'none', background: 'transparent', color: colapsado ? '#64748b' : '#0284c7', cursor: 'pointer', display: 'flex', flexShrink: 0 }}
                            >
                              {colapsado ? <ChevronRight size={14} /> : <ChevronDown size={14} />}
                            </button>
                          ) : (
                            <span style={{ width: '18px', height: '18px', flexShrink: 0 }} aria-hidden="true" />
                          )}
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              padding: '2px 7px',
                              borderRadius: '6px',
                              background: esRaiz ? '#2563eb' : '#f1f5f9',
                              color: esRaiz ? '#ffffff' : '#475569',
                              fontSize: '12px',
                              fontWeight: 600,
                              flexShrink: 0,
                            }}
                          >
                            {u.ruta || `${u.nivel}`}
                          </span>
                          <span style={{ color: '#0f172a', fontWeight: esRaiz ? 600 : (u.nivel === 2 ? 500 : 400) }}>
                            {u.alias || u.nombre_estandar}
                          </span>
                        </div>
                      );
                    });
                  })()}
                </div>
              )}
            </div>
          ) : (
          <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'flex', gap: '10px' }}>
              {([
                { value: 'publico' as PlantillaSector, label: 'Sector Público', icon: <Globe2 size={15} /> },
                { value: 'privado' as PlantillaSector, label: 'Sector Privado', icon: <Building2 size={15} /> },
              ]).map((op) => {
                const active = sector === op.value;
                const locked = unidades.length > 0;
                return (
                  <button
                    key={op.value}
                    type="button"
                    className={`tab-item ${active ? 'active' : ''}`}
                    onClick={() => {
                      if (!locked) {
                        setSector(op.value);
                        setEstructuraInicialAbierta(true);
                      }
                    }}
                    disabled={locked}
                    title={locked ? 'Para cambiar de sector debes reiniciar la estructura' : undefined}
                    style={{
                      flex: 1,
                      justifyContent: 'center',
                      border: '1px solid #cbd5e1',
                      borderRadius: '8px',
                      opacity: locked && !active ? 0.55 : 1,
                      cursor: locked ? 'not-allowed' : 'pointer',
                    }}
                  >
                    {op.icon}
                    <span>{op.label}</span>
                  </button>
                );
              })}
            </div>
            {unidades.length > 0 && (
              <div style={{ fontSize: '12px', color: '#64748b', marginTop: '-6px' }}>
                Sector bloqueado porque ya existe una estructura guardada. Para cambiarlo, usa “Reiniciar estructura”.
              </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', padding: '14px', borderRadius: '10px', background: '#f8fafc', border: '1px solid #e2e8f0' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap', marginBottom: (unidades.length > 0 || estructuraInicialAbierta) ? '4px' : '0px' }}>
                    {unidades.length > 0 ? (
                  <span style={{ fontSize: '13px', fontWeight: 600, color: '#334155' }}>
                    Estructura organizacional (puedes editar el alias con el lápiz)
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setEstructuraInicialAbierta((prev) => !prev)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '8px',
                      border: 'none',
                      background: 'transparent',
                      padding: 0,
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                  >
                    <ChevronRight
                      size={15}
                      color="#64748b"
                      style={{
                        flexShrink: 0,
                        transform: estructuraInicialAbierta ? 'rotate(90deg)' : 'none',
                        transition: 'transform 0.15s ease',
                      }}
                    />
                    <span style={{ fontSize: '13px', fontWeight: 600, color: '#334155' }}>
                      Estructura organizacional inicial ({borradores.length} áreas de referencia)
                    </span>
                    <span style={{ fontSize: '12px', fontWeight: 600, color: '#2563eb' }}>
                      {estructuraInicialAbierta ? 'Ocultar' : 'Ver / Personalizar'}
                    </span>
                  </button>
                )}
                    {unidades.length > 0 ? (
                  confirmandoReinicio ? (
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', padding: '5px 10px', borderRadius: '8px', background: '#fef2f2', border: '1px solid #fecaca' }}>
                      <span style={{ fontSize: '12px', color: '#b91c1c', fontWeight: 500 }}>¿Reiniciar áreas actuales?</span>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => void handleReiniciarEstructura()}
                        style={{ padding: '4px 10px', borderRadius: '6px', border: 'none', background: '#dc2626', color: '#ffffff', fontSize: '12px', fontWeight: 500, cursor: 'pointer' }}
                      >
                        Sí, reiniciar
                      </button>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => setConfirmandoReinicio(false)}
                        style={{ padding: '4px 8px', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#ffffff', color: '#475569', fontSize: '12px', cursor: 'pointer' }}
                      >
                        Cancelar
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => setConfirmandoReinicio(true)}
                      style={{ padding: '5px 10px', borderRadius: '7px', border: '1px solid #fecaca', background: '#fef2f2', color: '#b91c1c', fontSize: '12px', fontWeight: 500, cursor: 'pointer' }}
                    >
                      Reiniciar estructura
                    </button>
                  )
                ) : (
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '12px', color: '#64748b' }}>
                      <Pencil size={12} color="#2563eb" />
                      <span>Luego podrás editar el alias de cada área aquí mismo</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setBorradores(plantillaPreview);
                        setColapsadosBorrador(calcularColapsadosDesdeNivel2(plantillaPreview, sector === 'privado' ? 4 : 2));
                      }}
                      style={{ padding: '4px 10px', borderRadius: '7px', border: '1px solid #cbd5e1', background: '#ffffff', color: '#334155', fontSize: '12px', fontWeight: 500, cursor: 'pointer' }}
                    >
                      Restaurar plantilla
                    </button>
                  </div>
                )}
              </div>
                {unidades.length > 0 ? (
                (() => {
                  const nodosUnidades: Array<{ u: (typeof unidades)[number]; tieneHijos: boolean }> = [];
                  const idsSet = new Set(unidades.map((u) => u.id));
                  const visitarUnidades = (parentId: string | null) => {
                    const hijos = unidades.filter((u) => (u.parentUnitId && idsSet.has(u.parentUnitId) ? u.parentUnitId : null) === parentId);
                    hijos.forEach((u) => {
                      const tieneHijos = unidades.some((c) => c.parentUnitId === u.id);
                      nodosUnidades.push({ u, tieneHijos });
                      if (tieneHijos && !colapsadosUnidades[u.id]) {
                        visitarUnidades(u.id);
                      }
                    });
                  };
                  visitarUnidades(null);
                  return nodosUnidades.map(({ u, tieneHijos }) => {
                    const esRaiz = u.nivel === 1;
                    const indent = Math.max(0, (u.nivel - 1) * 20);
                    const valorActual = aliasEdits[u.id] ?? (u.alias || u.nombre_estandar);
                    const colapsado = Boolean(colapsadosUnidades[u.id]);
                    return (
                      <div
                        key={u.id}
                        style={{
                          marginLeft: `${indent}px`,
                          display: 'flex',
                          alignItems: 'center',
                          gap: '10px',
                          padding: esRaiz ? '8px 12px' : '6px 10px',
                          borderRadius: '8px',
                          border: `1px solid ${esRaiz ? '#bfdbfe' : '#e2e8f0'}`,
                          background: esRaiz ? '#eff6ff' : '#ffffff',
                          fontSize: '13.5px',
                        }}
                      >
                        {tieneHijos ? (
                          <button
                            type="button"
                            onClick={() => setColapsadosUnidades((prev) => ({ ...prev, [u.id]: !prev[u.id] }))}
                            title={colapsado ? 'Expandir subáreas' : 'Colapsar subáreas'}
                            style={{ padding: '2px', border: 'none', background: 'transparent', color: colapsado ? '#64748b' : '#0284c7', cursor: 'pointer', display: 'flex', flexShrink: 0 }}
                          >
                            {colapsado ? <ChevronRight size={14} /> : <ChevronDown size={14} />}
                          </button>
                        ) : (
                          <span style={{ width: '18px', height: '18px', flexShrink: 0 }} aria-hidden="true" />
                        )}
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            padding: '2px 7px',
                            borderRadius: '6px',
                            background: esRaiz ? '#2563eb' : '#f1f5f9',
                            color: esRaiz ? '#ffffff' : '#475569',
                            fontSize: '12px',
                            fontWeight: 600,
                            flexShrink: 0,
                          }}
                        >
                          {u.ruta || `${u.nivel}`}
                        </span>
                        <input
                          type="text"
                          value={valorActual}
                          onChange={(e) => handleAliasChange(u.id, e.target.value)}
                          placeholder={u.nombre_estandar}
                          style={{
                            flex: 1,
                            minWidth: 0,
                            padding: '4px 8px',
                            borderRadius: '6px',
                            border: '1px solid #cbd5e1',
                            background: '#ffffff',
                            color: '#0f172a',
                            fontSize: '13.5px',
                            fontWeight: esRaiz ? 600 : (u.nivel === 2 ? 500 : 400),
                          }}
                        />
                      </div>
                    );
                  });
                })()
              ) : !estructuraInicialAbierta ? null : (
                (() => {
                  const nodosOrdenados: Array<{ key: string; parentKey: string | null; name: string; unitType: GestorUnitBorrador['unitType']; nivel: number; codigo: string; tieneHijos: boolean }> = [];
                  const visitar = (parentKey: string | null, prefijo: string, nivel: number) => {
                    const hijos = borradores.filter((n) => n.parentKey === parentKey);
                    hijos.forEach((h, i) => {
                      const codigo = prefijo ? `${prefijo}.${i + 1}` : `${i + 1}`;
                      const tieneHijos = borradores.some((c) => c.parentKey === h.key);
                      nodosOrdenados.push({ key: h.key, parentKey: h.parentKey, name: h.name, unitType: h.unitType, nivel, codigo, tieneHijos });
                      if (!colapsadosBorrador[h.key]) {
                        visitar(h.key, codigo, nivel + 1);
                      }
                    });
                  };
                  visitar(null, '', 1);
                  const crearBorradorExtra = (
                    parentKey: string | null,
                    name: string,
                    unitType: GestorUnitBorrador['unitType'],
                  ): GestorUnitBorrador => {
                    const nuevaKey = `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
                    return {
                      key: nuevaKey,
                      parentKey,
                      name,
                      unitType,
                      metadata: {
                        plantilla: {
                          origen: sector,
                          version: '2026-11',
                          nombre_original: name,
                          key_plantilla: nuevaKey,
                        },
                      },
                    };
                  };
                  const eliminarSubarbol = (targetKey: string) => {
                    const quitar = new Set<string>([targetKey]);
                    let agregado = true;
                    while (agregado) {
                      agregado = false;
                      borradores.forEach((b) => {
                        if (b.parentKey && quitar.has(b.parentKey) && !quitar.has(b.key)) {
                          quitar.add(b.key);
                          agregado = true;
                        }
                      });
                    }
                    setBorradores((prev) => prev.filter((b) => !quitar.has(b.key)));
                  };

                  return nodosOrdenados.map((nodo) => {
                    const esRaiz = nodo.nivel === 1;
                    const indent = Math.max(0, (nodo.nivel - 1) * 20);
                    return (
                      <div
                        key={nodo.key}
                        style={{
                          marginLeft: `${indent}px`,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '8px',
                          padding: esRaiz ? '8px 12px' : '6px 10px',
                          borderRadius: '8px',
                          border: `1px solid ${esRaiz ? '#bfdbfe' : '#e2e8f0'}`,
                          background: esRaiz ? '#eff6ff' : '#ffffff',
                          fontSize: '13.5px',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1, minWidth: 0 }}>
                          {nodo.tieneHijos ? (
                            <button
                              type="button"
                              onClick={() => setColapsadosBorrador((prev) => ({ ...prev, [nodo.key]: !prev[nodo.key] }))}
                              title={colapsadosBorrador[nodo.key] ? 'Expandir subáreas' : 'Colapsar subáreas'}
                              style={{ padding: '2px', border: 'none', background: 'transparent', color: colapsadosBorrador[nodo.key] ? '#64748b' : '#0284c7', cursor: 'pointer', display: 'flex', flexShrink: 0 }}
                            >
                              {colapsadosBorrador[nodo.key] ? <ChevronRight size={14} /> : <ChevronDown size={14} />}
                            </button>
                          ) : (
                            <span style={{ width: '18px', height: '18px', flexShrink: 0 }} aria-hidden="true" />
                          )}
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              padding: '2px 7px',
                              borderRadius: '6px',
                              background: esRaiz ? '#2563eb' : '#f1f5f9',
                              color: esRaiz ? '#ffffff' : '#475569',
                              fontSize: '12px',
                              fontWeight: 600,
                              flexShrink: 0,
                            }}
                          >
                            {nodo.codigo}
                          </span>
                          <input
                            type="text"
                            value={nodo.name}
                            onChange={(e) => {
                              const val = e.target.value;
                              setBorradores((prev) => prev.map((b) => (b.key === nodo.key ? { ...b, name: val } : b)));
                            }}
                            style={{
                              flex: 1,
                              minWidth: 0,
                              padding: '4px 8px',
                              borderRadius: '6px',
                              border: '1px solid #cbd5e1',
                              fontSize: '13.5px',
                              background: '#ffffff',
                              color: '#0f172a',
                              fontWeight: esRaiz ? 600 : (nodo.nivel === 2 ? 500 : 400),
                            }}
                          />
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexShrink: 0 }}>
                          <button
                            type="button"
                            onClick={() => {
                              setBorradores((prev) => [
                                ...prev,
                                crearBorradorExtra(nodo.parentKey, 'Nueva área', nodo.unitType),
                              ]);
                            }}
                            title="Agregar área en el mismo nivel"
                            style={{ padding: '4px 6px', borderRadius: '6px', border: '1px solid #e2e8f0', background: '#ffffff', color: '#0066ff', cursor: 'pointer', display: 'flex' }}
                          >
                            <Plus size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setColapsadosBorrador((prev) => ({ ...prev, [nodo.key]: false }));
                              setBorradores((prev) => [
                                ...prev,
                                crearBorradorExtra(nodo.key, 'Nueva subárea', nodo.unitType === 'central' ? 'oficina' : nodo.unitType),
                              ]);
                            }}
                            title="Agregar subárea hija"
                            style={{ padding: '4px 6px', borderRadius: '6px', border: '1px solid #bfdbfe', background: '#eff6ff', color: '#0284c7', cursor: 'pointer', display: 'flex' }}
                          >
                            <CornerDownRight size={13} />
                          </button>
                          {!esRaiz && (
                            <button
                              type="button"
                              onClick={() => eliminarSubarbol(nodo.key)}
                              title="Eliminar área"
                              style={{ padding: '4px 6px', borderRadius: '6px', border: '1px solid #fecaca', background: '#fef2f2', color: '#b91c1c', cursor: 'pointer', display: 'flex' }}
                            >
                              <Trash2 size={13} />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  });
                })()
              )}
            </div>

            {unidades.length > 0 ? (
              <button
                type="button"
                className="btn-save"
                disabled={saving}
                onClick={() => void handleGuardarAliasesLote()}
                style={{ alignSelf: 'flex-start' }}
              >
                <Check size={15} />
                <span>{saving ? 'Guardando...' : 'Guardar cambios'}</span>
              </button>
            ) : (
              <button
                type="button"
                className="btn-save"
                disabled={saving}
                onClick={handlePrecargarPlantilla}
                style={{ alignSelf: 'flex-start' }}
              >
                <Check size={15} />
                <span>{saving ? 'Aplicando...' : 'Aplicar esta estructura inicial'}</span>
              </button>
            )}
          </div>
          )}
        </div>
      )}

      {/* Bloque 1: Paso 1: sede central con jerarquia propia + sedes externas */}
      <div className="cfg-card" style={{ gridColumn: '1 / -1' }}>
        <div
          className="card-header"
          style={{
            position: 'sticky',
            top: 0,
            zIndex: 10,
            background: '#ffffff',
            borderBottom: '1px solid #f1f5f9',
          }}
        >
          <div className="card-icon" style={{ background: '#eff6ff', color: '#2563eb' }}>
            <Building2 size={18} />
          </div>
          <div style={{ flex: 1 }}>
            <h2>Paso 2 · Alcance de Sedes</h2>
            <p>Define si tu organización opera desde una sede única o múltiples sedes.</p>
          </div>
          {sedes.length > 0 && (
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', flexShrink: 0, flexWrap: 'wrap' }}>
              {editandoSedes && modoSedes === 'varias' && (
                <button
                  type="button"
                  className="cfg-action-btn accent"
                  onClick={() => {
                    setEditandoSedes(true);
                    setModoSedes('varias');
                    setOmitirRegistroExternas(false);
                    setRegistrandoExternas(true);
                    setExternas((prev) => (prev.length > 0 ? prev : [nuevaSedeVacia()]));
                    setSucursalActivaIdx(0);
                    requestAnimationFrame(() => {
                      nuevaSedeFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                    });
                  }}
                >
                  <Plus size={14} />
                  <span>Agregar sede</span>
                </button>
              )}
              <button
                type="button"
                className="cfg-action-btn"
                onClick={() => {
                  if (editandoSedes) {
                    setOrderUndoStack([]);
                    setOrderRedoStack([]);
                    setDirtyOrderSedes(false);
                    setDirtyUpdatedSedeIds(new Set());
                    setRegistrandoExternas(false);
                    setExternas([]);
                    setSedeExternaEditId(null);
                    setSedeExternaDraft(null);
                    setMapaSedeCentralAbierto(false);
                    setEditandoSedes(false);
                    void cargarEstado();
                  } else {
                    setEditandoSedes(true);
                  }
                }}
              >
                {editandoSedes ? <X size={14} /> : <Pencil size={14} />}
                <span>{editandoSedes ? 'Cancelar' : 'Editar'}</span>
              </button>
            </div>
          )}
        </div>

        {sedes.length > 0 && !editandoSedes ? (
          <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '13.5px', color: '#475569', fontWeight: 500 }}>
                {sedesExternas.length > 0 || modoSedes === 'varias' ? 'Múltiples sedes' : 'Sede única'} · {sedes.length} {sedes.length === 1 ? 'sede registrada' : 'sedes registradas'}
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '4px 10px', borderRadius: '999px', background: '#ecfdf5', border: '1px solid #a7f3d0', fontSize: '12.5px', color: '#059669', fontWeight: 600 }}>
                <CheckCircle2 size={14} />
                <span>Guardado</span>
              </span>
            </div>

            {sedePrincipal ? (
              <div style={{ padding: '12px 14px', borderRadius: '8px', background: '#ffffff', border: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px' }}>
                  <Building2 size={15} color="#2563eb" style={{ flexShrink: 0 }} />
                  <span style={{ color: '#64748b' }}>{sedesExternas.length > 0 || modoSedes === 'varias' ? 'Sede Principal:' : 'Sede:'}</span>
                  <span style={{ color: '#0f172a', fontWeight: 600 }}>{sedePrincipal.nombre}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13.5px', color: '#475569', paddingLeft: '23px' }}>
                  <MapPin size={14} color="#64748b" style={{ flexShrink: 0 }} />
                  <span>
                    {Array.from(new Set([sedePrincipal.direccion, sedePrincipal.distrito, sedePrincipal.provincia, sedePrincipal.departamento, sedePrincipal.pais].filter(Boolean)))
                      .join(' · ') || 'Sin dirección registrada'}
                    {sedePrincipal.referencia_ubicacion ? ` · Ref: ${sedePrincipal.referencia_ubicacion}` : ''}
                  </span>
                </div>
              </div>
            ) : modoSedes !== 'sin_sede' && (
              <div style={{ padding: '11px 14px', borderRadius: '8px', background: '#fffbeb', border: '1px solid #fde68a', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13.5px' }}>
                  <Building2 size={15} color="#d97706" style={{ flexShrink: 0 }} />
                  <span style={{ color: '#92400e', fontWeight: 500 }}>Sede Principal: Te hace falta registrar la Sede Principal</span>
                </div>
                <button
                  type="button"
                  onClick={() => setEditandoSedes(true)}
                  style={{ padding: '5px 11px', borderRadius: '7px', border: '1px solid #fcd34d', background: '#ffffff', color: '#b45309', fontSize: '12px', fontWeight: 600, cursor: 'pointer' }}
                >
                  Registrar ahora
                </button>
              </div>
            )}

            {sedesRaiz.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={() => setSucursalesLecturaAbiertas((prev) => !prev)}
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    borderRadius: '8px',
                    background: sucursalesLecturaAbiertas ? '#f8fafc' : '#ffffff',
                    border: '1px solid #e2e8f0',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '10px',
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px' }}>
                    <ChevronRight
                      size={15}
                      color="#64748b"
                      style={{
                        flexShrink: 0,
                        transform: sucursalesLecturaAbiertas ? 'rotate(90deg)' : 'none',
                        transition: 'transform 0.15s ease',
                      }}
                    />
                    <Building size={15} color="#0284c7" style={{ flexShrink: 0 }} />
                    <span style={{ color: '#0f172a', fontWeight: 600 }}>Sucursales registradas</span>
                    <span
                      style={{
                        fontSize: '12px',
                        fontWeight: 600,
                        color: '#475569',
                        background: '#f1f5f9',
                        border: '1px solid #e2e8f0',
                        borderRadius: '999px',
                        padding: '1px 8px',
                      }}
                    >
                      {sedesRaiz.length}
                    </span>
                  </div>
                  <span style={{ fontSize: '12.5px', fontWeight: 600, color: '#2563eb' }}>
                    {sucursalesLecturaAbiertas ? 'Ocultar' : `Ver (${Math.min(10, sedesRaiz.length)} de ${sedesRaiz.length})`}
                  </span>
                </button>

                {sucursalesLecturaAbiertas && (
                  <>
                    {renderBarraFiltroSedes()}

                    {(() => {
                      const renderNodoLectura = (s: SedeRow, idx: number, nivel: number): React.ReactNode => {
                        const hijosRaw = hijosPorSede.get(s.id) ?? [];
                        const hijos = hayFiltroSedeActivo && !coincideSede(s)
                          ? hijosRaw.filter((h) => coincideSede(h) || tieneDescendienteCoincidente(h.id))
                          : hijosRaw;
                        const tieneHijos = hijos.length > 0;
                        const abierto = hayFiltroSedeActivo || Boolean(sedesAbiertas[s.id]);
                        const direccionTxt =
                          Array.from(new Set([s.direccion, s.distrito, s.provincia, s.departamento, s.pais].filter(Boolean))).join(' · ') ||
                          'Sin dirección registrada';
                        const areaAdscritaId = vinculoSedeArea[s.id] ?? areaGeneralSucursalesId ?? '';
                        const areaAdscritaUnidad = areaAdscritaId ? unidades.find((u) => u.id === areaAdscritaId) : undefined;
                        const areaAdscritaNombre = areaAdscritaUnidad ? areaAdscritaUnidad.alias || areaAdscritaUnidad.nombre_estandar : '';
                        return (
                          <React.Fragment key={s.id}>
                            <div
                              style={{
                                marginLeft: `${nivel * 24}px`,
                                padding: '10px 14px',
                                borderRadius: '8px',
                                background: '#ffffff',
                                border: '1px solid #e2e8f0',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '5px',
                              }}
                            >
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px' }}>
                                  {tieneHijos ? (
                                    <button
                                      type="button"
                                      onClick={() => setSedesAbiertas((p) => ({ ...p, [s.id]: !p[s.id] }))}
                                      style={{ border: 'none', background: 'transparent', padding: 0, cursor: 'pointer', display: 'inline-flex', color: '#64748b' }}
                                      aria-label={`Expandir ${s.nombre}`}
                                    >
                                      <ChevronRight size={15} style={{ transform: abierto ? 'rotate(90deg)' : 'none', transition: 'transform 0.15s ease' }} />
                                    </button>
                                  ) : (
                                    <span style={{ width: '15px', flexShrink: 0 }} />
                                  )}
                                  <Building size={15} color="#0284c7" style={{ flexShrink: 0 }} />
                                  <span style={{ color: '#64748b' }}>{s.tipo_codigo === 'anexo' || nivel > 1 ? 'Anexo:' : `Sucursal ${idx + 1}:`}</span>
                                  <span style={{ color: '#0f172a', fontWeight: 500 }}>{s.nombre}</span>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                  {!s.es_principal && (areasPropiasPorSede[s.id] ?? 0) === 0 && (
                                    <span
                                      style={{
                                        fontSize: '11.5px',
                                        fontWeight: 600,
                                        borderRadius: '999px',
                                        padding: '2px 9px',
                                        background: replicarEstructuraSedes ? '#ecfdf5' : '#fffbeb',
                                        border: `1px solid ${replicarEstructuraSedes ? '#a7f3d0' : '#fde68a'}`,
                                        color: replicarEstructuraSedes ? '#059669' : '#b45309',
                                      }}
                                    >
                                      {replicarEstructuraSedes
                                        ? (() => {
                                            const heredables = unidades.filter(
                                              (u) => u.unitType !== 'central' && !/^(auditor[ií]a interna|[oó]rgano de control institucional)$/i.test(u.nombre_estandar.trim()),
                                            );
                                            const total = heredables.length > 0 ? heredables.length : unidades.length;
                                            return total > 0
                                              ? `Hereda las ${total} áreas del Paso 1`
                                              : 'Sin áreas en el Paso 1';
                                          })()
                                        : 'Sin áreas asignadas'}
                                    </span>
                                  )}
                                  {!s.es_principal && areaAdscritaNombre && (
                                    <span
                                      style={{
                                        fontSize: '11.5px',
                                        fontWeight: 600,
                                        borderRadius: '999px',
                                        padding: '2px 9px',
                                        background: '#eff6ff',
                                        border: '1px solid #bfdbfe',
                                        color: '#0369a1',
                                      }}
                                    >
                                      {`Área: ${areaAdscritaNombre}`}
                                    </span>
                                  )}
                                  {!s.es_principal && (areasPropiasPorSede[s.id] ?? 0) > 0 && (
                                    <span
                                      style={{
                                        fontSize: '11.5px',
                                        fontWeight: 600,
                                        color: '#0369a1',
                                        background: '#eff6ff',
                                        border: '1px solid #bfdbfe',
                                        borderRadius: '999px',
                                        padding: '2px 9px',
                                      }}
                                    >
                                      {`${areasPropiasPorSede[s.id]} áreas propias`}
                                    </span>
                                  )}
                                  {!s.es_principal && (areasPropiasPorSede[s.id] ?? 0) === 0 && (
                                    <button
                                      type="button"
                                      className="cfg-action-btn"
                                      onClick={() => {
                                        setEditandoSedes(true);
                                        setSedeExternaEditId(s.id);
                                        setSedeExternaDraft(sedeADatos(s));
                                        setTabEdicionSede('jerarquia');
                                        setConfirmandoReplicarTodas(false);
                                        void cargarAreasDeSede(s.id);
                                      }}
                                    >
                                      <Layers size={13} />
                                      <span>{replicarEstructuraSedes ? 'Personalizar áreas' : 'Asignar áreas'}</span>
                                    </button>
                                  )}
                                  {tieneHijos && (
                                    <button
                                      type="button"
                                      onClick={() => setSedesAbiertas((p) => ({ ...p, [s.id]: !p[s.id] }))}
                                      style={{ fontSize: '11.5px', fontWeight: 600, color: '#475569', background: '#f1f5f9', border: '1px solid #e2e8f0', borderRadius: '999px', padding: '2px 9px', cursor: 'pointer' }}
                                    >
                                      {hijos.length} {hijos.length === 1 ? 'anexo' : 'anexos'}
                                    </button>
                                  )}
                                </div>
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: '#475569', paddingLeft: '46px' }}>
                                <MapPin size={13} color="#64748b" style={{ flexShrink: 0 }} />
                                <span>
                                  {direccionTxt}
                                  {s.referencia_ubicacion ? ` · Ref: ${s.referencia_ubicacion}` : ''}
                                </span>
                              </div>
                            </div>
                            {tieneHijos && abierto && hijos.map((h, hi) => renderNodoLectura(h, hi, nivel + 1))}
                          </React.Fragment>
                        );
                      };
                      if (sedesRaizVisibles.length === 0 && hayFiltroSedeActivo) {
                        return <div style={{ fontSize: '13px', color: '#64748b', padding: '8px 4px' }}>No hay sedes que coincidan con el filtro.</div>;
                      }
                      return (
                        <>
                          {sedesRaizVisibles.map((s, idx) => renderNodoLectura(s, idx, s.tipo_codigo === 'anexo' ? 2 : 1))}
                          {renderPaginadorSedes()}
                        </>
                      );
                    })()}
                  </>
                )}
              </>
            )}
          </div>
        ) : (
        <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '14px', alignItems: 'center' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <span style={{ fontSize: '13px', fontWeight: 600, color: '#334155' }}>Modalidad operativa de sedes</span>
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                {([
                  { value: 'una' as ModoSedes, label: 'Sede única' },
                  { value: 'varias' as ModoSedes, label: 'Múltiples sedes' },
                  { value: 'sin_sede' as ModoSedes, label: 'Sin sede física' },
                ]).map((op) => (
                  <button
                    key={op.value}
                    type="button"
                    className={`tab-item ${modoSedes === op.value ? 'active' : ''}`}
                    onClick={() => void handleSeleccionarModo(op.value)}
                    style={{ border: '1px solid #cbd5e1', borderRadius: '8px' }}
                  >
                    {op.label}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ padding: '10px 14px', borderRadius: '10px', background: '#f8fafc', border: '1px solid #e2e8f0', fontSize: '12.5px', color: '#64748b', lineHeight: 1.45 }}>
              {modoSedes === 'una' && <div style={{ color: '#334155', fontWeight: 600 }}>Sede única · Operación centralizada</div>}
              {modoSedes === 'varias' && <div style={{ color: '#334155', fontWeight: 600 }}>Múltiples sedes · Sede principal y sucursales</div>}
              {modoSedes === 'sin_sede' && <div style={{ color: '#334155', fontWeight: 600 }}>Sin sede física · Operación sin sede asignada</div>}
              <div>
                Sedes registradas: <strong style={{ color: '#0f172a', fontWeight: 600 }}>{effectiveLoading ? '...' : sedes.length}</strong>
                {effectiveLoading ? '' : ` (1 principal + ${Math.max(0, sedes.length - 1)} ${sedes.length - 1 === 1 ? 'sucursal' : 'sucursales'})`}
                {' · '}Sede Principal:{' '}
                {sedePrincipal ? (
                  <span style={{ color: '#059669', fontWeight: 600 }}>{sedePrincipal.nombre}</span>
                ) : (
                  <span style={{ color: '#d97706', fontWeight: 600 }}>Te hace falta registrar la Sede Principal</span>
                )}
              </div>
            </div>
          </div>

          {pendingModoCritico && (
            <div
              role="dialog"
              aria-modal="true"
              style={{
                position: 'fixed',
                inset: 0,
                zIndex: 9999,
                background: 'rgba(15, 23, 42, 0.55)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '16px',
              }}
            >
              <div
                style={{
                  width: '100%',
                  maxWidth: '460px',
                  background: '#ffffff',
                  borderRadius: '14px',
                  border: '1px solid #fecaca',
                  boxShadow: '0 20px 40px rgba(15, 23, 42, 0.25)',
                  padding: '22px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '14px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: '#fee2e2', color: '#dc2626', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <ShieldAlert size={20} />
                  </div>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '15.5px', fontWeight: 700, color: '#0f172a' }}>
                      ¿Seguro que quieres guardar este cambio?
                    </h3>
                    <p style={{ margin: '2px 0 0', fontSize: '12.5px', color: '#64748b' }}>
                      Cambio crítico de modalidad de sedes
                    </p>
                  </div>
                </div>
                <p style={{ margin: 0, fontSize: '13.5px', color: '#334155', lineHeight: 1.5 }}>
                  {pendingModoCritico === 'sin_sede'
                    ? `Al cambiar a "Sin sede física", se eliminarán las ${sedes.length} sede(s) registradas de tu organización.`
                    : `Al cambiar a "Sede única", se eliminarán las ${sedesExternas.length} sucursal(es) registradas y solo permanecerá la Sede Principal.`}
                </p>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '4px' }}>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => setPendingModoCritico(null)}
                    style={{ padding: '8px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#ffffff', color: '#475569', fontSize: '13px', fontWeight: 500, cursor: 'pointer' }}
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void handleConfirmarModoCritico()}
                    style={{ padding: '8px 16px', borderRadius: '8px', border: 'none', background: '#dc2626', color: '#ffffff', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}
                  >
                    {saving ? 'Eliminando...' : 'Sí, eliminar y guardar'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {modoSedes !== '' && modoSedes !== 'sin_sede' && modoSedes !== 'varias' && (
            <form onSubmit={handleCrearSedeCentral} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '7px', fontSize: '13.5px', fontWeight: 600, color: '#0f172a' }}>
                <Building2 size={15} color="#2563eb" />
                <span>{sedePrincipal ? 'Sede' : 'Registrar Sede'}</span>
              </label>
              <SedeUbicacionFields
                valor={sedeCentral}
                onChange={(patch) => setSedeCentral((prev) => ({ ...prev, ...patch }))}
                placeholderNombre="Nombre de la sede"
              />
              <button type="submit" className="btn-save" disabled={saving} style={{ alignSelf: 'flex-start' }}>
                <Plus size={15} />
                <span>{saving ? 'Guardando...' : sedePrincipal ? 'Actualizar Sede' : 'Crear Sede'}</span>
              </button>
            </form>
          )}

          {modoSedes === 'varias' && (
            <>
              {/* Bloque jerárquico de sucursales se muestra debajo de Sede Principal */}

              {MOSTRAR_CONTADOR_SEDES && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap', padding: '10px 14px', borderRadius: '8px', background: '#f8fafc', border: '1px solid #e2e8f0' }}>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '13.5px', fontWeight: 600, color: '#334155' }}>Sede Principal</span>
                  <input
                    type="text"
                    value="1"
                    readOnly
                    aria-label="Cantidad de sede principal"
                    style={{ padding: '7px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', width: '52px', fontSize: '13.5px', background: '#f1f5f9', color: '#475569', textAlign: 'center', fontWeight: 600, cursor: 'default' }}
                  />
                </div>
                <span style={{ color: '#94a3b8', fontWeight: 600 }}>+</span>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                  <label htmlFor="gp-cantidad-sucursales" style={{ fontSize: '13.5px', fontWeight: 600, color: '#334155', margin: 0 }}>
                    Sucursales
                  </label>
                  <input
                    id="gp-cantidad-sucursales"
                    type="number"
                    min="1"
                    value={Math.max(1, (parseInt(cantidadSedes, 10) || 2) - 1)}
                    onChange={(e) => {
                      const val = parseInt(e.target.value, 10);
                      const sucursales = Number.isFinite(val) && val >= 1 ? val : 1;
                      setCantidadSedes(String(sucursales + 1));
                    }}
                    style={{ padding: '7px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', width: '76px', fontSize: '13.5px', background: '#ffffff', color: '#0f172a', textAlign: 'center' }}
                  />
                </div>
                <span style={{ fontSize: '13px', color: '#64748b' }}>
                  · Total: <strong style={{ color: '#0f172a' }}>{Math.max(2, parseInt(cantidadSedes, 10) || 2)}</strong> sedes
                </span>
                {(cantidadGuardada === null || Number(cantidadSedes) !== cantidadGuardada) && (
                  <button
                    type="button"
                    className="btn-save"
                    disabled={saving}
                    onClick={() => void handleGuardarCantidad(false)}
                  >
                    <Check size={15} />
                    <span>Guardar cantidad</span>
                  </button>
                )}
              </div>
              )}

              {registrandoExternas && (
                <form ref={nuevaSedeFormRef} onSubmit={handleGuardarSedesExternas} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {externas.map((s, i) => {
                    const numeroSucursal = sedesRaiz.length + i + 1;
                    const abierta = i === sucursalActivaIdx;
                    const completa = Boolean(s.nombre.trim());
                    if (!abierta) {
                      return (
                        <div
                          key={i}
                          onClick={() => setSucursalActivaIdx(i)}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '12px',
                            padding: '10px 14px',
                            borderRadius: '8px',
                            border: '1px solid #e2e8f0',
                            background: '#f8fafc',
                            cursor: 'pointer',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13.5px' }}>
                            <Building size={14} color="#0284c7" />
                            <span style={{ fontWeight: 600, color: '#334155' }}>Sucursal {numeroSucursal}</span>
                            <span style={{ color: completa ? '#0f172a' : '#94a3b8' }}>
                              {completa ? `· ${s.nombre.trim()}` : '· Pendiente de completar'}
                            </span>
                          </div>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '12px', fontWeight: 500, color: completa ? '#059669' : '#2563eb' }}>
                            {completa && <Pencil size={12} />}
                            <span>{completa ? 'Lista · Editar' : 'Completar'}</span>
                          </span>
                        </div>
                      );
                    }

                    return (
                      <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: '10px', padding: '14px', borderRadius: '10px', border: '1px solid #bfdbfe', background: '#ffffff' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '13.5px', fontWeight: 600, color: '#0f172a' }}>
                            <Building size={15} color="#0284c7" />
                            <span>
                              {(tipoNuevaSedeMap[i] ?? 'sucursal') === 'anexo'
                                ? `Nuevo Anexo${(() => {
                                    const pid = padreNuevaSedeMap[i];
                                    const p = pid ? sedes.find((x) => x.id === pid) : null;
                                    return p ? ` · ${p.nombre}` : '';
                                  })()}`
                                : `Nueva Sucursal ${numeroSucursal}`}
                            </span>
                          </span>
                          {i < externas.length - 1 && (
                            <button
                              type="button"
                              onClick={() => setSucursalActivaIdx(i + 1)}
                              style={{ padding: '5px 10px', borderRadius: '7px', border: '1px solid #bfdbfe', background: '#eff6ff', color: '#1d4ed8', fontSize: '12px', fontWeight: 500, cursor: 'pointer' }}
                            >
                              Siguiente sucursal →
                            </button>
                          )}
                        </div>
                        <SedeUbicacionFields
                          valor={s}
                          onChange={(patch) => setExternas((prev) => prev.map((x, idx) => (idx === i ? { ...x, ...patch } : x)))}
                          placeholderNombre={(tipoNuevaSedeMap[i] ?? 'sucursal') === 'anexo' ? 'Nombre del anexo' : 'Nombre de la sucursal'}
                        />
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                          <span style={{ fontSize: '12.5px', fontWeight: 600, color: '#334155' }}>Tipo de sede</span>
                          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                            {([
                              { value: 'sucursal' as const, label: 'Sucursal' },
                              { value: 'anexo' as const, label: 'Anexo' },
                            ]).map((op) => {
                              const activo = (tipoNuevaSedeMap[i] ?? 'sucursal') === op.value;
                              return (
                                <button
                                  key={op.value}
                                  type="button"
                                  onClick={() => setTipoNuevaSedeMap((prev) => ({ ...prev, [i]: op.value }))}
                                  style={{
                                    padding: '6px 14px',
                                    borderRadius: '8px',
                                    border: `1px solid ${activo ? '#2563eb' : '#cbd5e1'}`,
                                    background: activo ? '#eff6ff' : '#ffffff',
                                    color: activo ? '#1d4ed8' : '#475569',
                                    fontSize: '12.5px',
                                    fontWeight: 600,
                                    cursor: 'pointer',
                                  }}
                                >
                                  {op.label}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                        {(tipoNuevaSedeMap[i] ?? 'sucursal') === 'anexo' && (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                            <span style={{ fontSize: '12.5px', fontWeight: 600, color: '#334155' }}>Pertenece a</span>
                            <SelectEstilizado
                              value={padreNuevaSedeMap[i] ?? ''}
                              placeholder="Selecciona la sede a la que pertenece..."
                              options={[
                                ...(sedePrincipal ? [{ value: sedePrincipal.id, label: `Sede Principal · ${sedePrincipal.nombre}` }] : []),
                                ...sedesRaiz
                                  .filter((r) => !r.id.startsWith('tmp-') && r.tipo_codigo !== 'anexo')
                                  .map((r) => ({ value: r.id, label: r.nombre })),
                              ]}
                              onChange={(padreId) => setPadreNuevaSedeMap((prev) => ({ ...prev, [i]: padreId }))}
                            />
                          </div>
                        )}
                        {unidades.length > 0 && (vinculosSedesAbierto || Object.keys(vinculoSedeArea).length > 0) && (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', paddingTop: '4px' }}>
                            <span style={{ fontSize: '12.5px', fontWeight: 600, color: '#334155' }}>
                              Área o gerencia de la Sede Principal a la que está adscrita
                            </span>
                            <SelectEstilizado
                              value={nuevaSucursalAreaMap[i] ?? ''}
                              placeholder="Selecciona área o gerencia..."
                              searchable
                              searchPlaceholder="Buscar área..."
                              options={[
                                { value: '', label: 'Independiente (sin área asignada)' },
                                ...unidades.map((u) => ({
                                  value: u.id,
                                  label: u.alias || u.nombre_estandar,
                                  ...(u.ruta ? { badge: u.ruta } : {}),
                                  nivel: u.nivel,
                                  parentValue: u.parentUnitId,
                                })),
                              ]}
                              onChange={(areaId) => setNuevaSucursalAreaMap((prev) => ({ ...prev, [i]: areaId }))}
                            />
                          </div>
                        )}
                      </div>
                    );
                  })}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                    <button type="submit" className="btn-save" disabled={saving}>
                      <Check size={15} />
                      <span>Agregar al borrador</span>
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => {
                        setRegistrandoExternas(false);
                        setExternas([]);
                      }}
                      style={{ padding: '7px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#ffffff', color: '#475569', fontSize: '12.5px', fontWeight: 500, cursor: 'pointer' }}
                    >
                      Cerrar formulario
                    </button>
                  </div>
                </form>
              )}

              {sedePrincipal && !mapaSedeCentralAbierto ? (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '10px', padding: '14px', borderRadius: '10px', background: '#ffffff', border: '1px solid #bfdbfe' }}>
                  <div style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: '#eff6ff', color: '#2563eb', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <Building2 size={16} />
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                        <div style={{ fontSize: '14px', fontWeight: 600, color: '#0f172a' }}>
                          Sede Principal · {sedePrincipal.nombre}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '12.5px', color: '#64748b' }}>
                          <MapPin size={12} style={{ flexShrink: 0 }} />
                          <span>
                            {Array.from(new Set([sedePrincipal.direccion, sedePrincipal.distrito, sedePrincipal.provincia, sedePrincipal.departamento, sedePrincipal.pais].filter(Boolean)))
                              .join(' · ') || 'Sin dirección registrada'}
                          </span>
                        </div>
                      </div>
                    </div>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '3px 10px', borderRadius: '999px', background: '#ecfdf5', border: '1px solid #a7f3d0', fontSize: '12px', color: '#059669', fontWeight: 600 }}>
                      <CheckCircle2 size={13} />
                      <span>Registrada</span>
                    </span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="cfg-action-btn"
                      onClick={() => setMapaSedeCentralAbierto(true)}
                    >
                      <Pencil size={13} />
                      <span>Editar ubicación</span>
                    </button>
                    <button
                      type="button"
                      className="cfg-action-btn"
                      onClick={() => abrirAltaAnexoPara(sedePrincipal.id)}
                    >
                      <Plus size={13} />
                      <span>Anexo</span>
                    </button>
                  </div>
                </div>
              ) : (
                <form
                  onSubmit={handleCrearSedeCentral}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '12px',
                    padding: '16px',
                    borderRadius: '10px',
                    background: '#ffffff',
                    border: '1px solid #e2e8f0',
                  }}
                >
                  <label style={{ display: 'flex', alignItems: 'center', gap: '7px', fontSize: '13.5px', fontWeight: 600, color: '#0f172a' }}>
                    <Building2 size={15} color="#2563eb" />
                    <span>{sedePrincipal ? 'Sede Principal' : 'Registrar Sede Principal'}</span>
                  </label>
                  <SedeUbicacionFields
                    valor={sedeCentral}
                    onChange={(patch) => setSedeCentral((prev) => ({ ...prev, ...patch }))}
                    placeholderNombre="Nombre de la Sede Principal"
                  />
                  <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                    <button type="submit" className="btn-save" disabled={saving} style={{ alignSelf: 'flex-start' }}>
                      <Plus size={15} />
                      <span>{saving ? 'Guardando...' : sedePrincipal ? 'Actualizar Sede Principal' : 'Crear Sede Principal'}</span>
                    </button>
                    {sedePrincipal && (
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => setMapaSedeCentralAbierto(false)}
                        style={{ padding: '7px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#ffffff', color: '#475569', fontSize: '12.5px', fontWeight: 500, cursor: 'pointer' }}
                      >
                        Ocultar mapa
                      </button>
                    )}
                  </div>
                </form>
              )}

              <div
                style={{
                  marginLeft: '14px',
                  paddingLeft: '16px',
                  borderLeft: '2px solid #e2e8f0',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                }}
              >
                {/* Bloque sutil y subordinado: ¿Cómo se organizan las áreas en tus sucursales? */}
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '8px',
                    padding: '10px 12px',
                    borderRadius: '10px',
                    background: '#f8fafc',
                    border: '1px solid #e2e8f0',
                  }}
                >
                  <span style={{ fontSize: '12px', fontWeight: 600, color: '#475569' }}>
                    ¿Cómo se organizan las áreas en tus sucursales?
                  </span>
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                      gap: '8px',
                    }}
                  >
                    {/* Tarjeta 1 compacta: Replicar áreas de la Sede Principal */}
                    {(() => {
                      const activoReplicar = replicarEstructuraSedes;
                      return (
                        <button
                          type="button"
                          role="switch"
                          aria-checked={activoReplicar}
                          onClick={() => {
                            const checked = !activoReplicar;
                            setReplicarEstructuraSedes(checked);
                            void guardarReplicacionEstructura(checked).then((res) => {
                              if (res.ok) {
                                setFeedback({
                                  type: 'ok',
                                  text: checked
                                    ? 'Todas las sedes reciben las áreas del Paso 1.'
                                    : 'Se desactivó la replicación. Las sedes sin áreas propias quedan como «Sin áreas asignadas».',
                                });
                              }
                            });
                          }}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '10px',
                            padding: '8px 12px',
                            borderRadius: '8px',
                            border: activoReplicar ? '1px solid #93c5fd' : '1px solid #e2e8f0',
                            background: activoReplicar ? '#eff6ff' : '#ffffff',
                            cursor: 'pointer',
                            textAlign: 'left',
                            transition: 'border-color 0.15s ease, background-color 0.15s ease',
                          }}
                        >
                          <div style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: '2px' }}>
                            <span style={{ fontSize: '12.5px', fontWeight: 600, color: '#1e293b' }}>
                              Replicar áreas de la Sede Principal
                            </span>
                            <span style={{ fontSize: '11px', color: '#64748b', lineHeight: 1.35 }}>
                              {activoReplicar
                                ? 'Cada sucursal recibe las áreas del Paso 1 (personalizables luego).'
                                : 'Apagado: inician sin áreas asignadas.'}
                            </span>
                          </div>
                          <span
                            aria-hidden="true"
                            style={{
                              width: '32px',
                              height: '18px',
                              borderRadius: '999px',
                              background: activoReplicar ? '#2563eb' : '#cbd5e1',
                              padding: '2px',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: activoReplicar ? 'flex-end' : 'flex-start',
                              flexShrink: 0,
                              transition: 'background-color 0.15s ease',
                            }}
                          >
                            <span
                              style={{
                                width: '14px',
                                height: '14px',
                                borderRadius: '999px',
                                background: '#ffffff',
                                boxShadow: '0 1px 2px rgba(15, 23, 42, 0.2)',
                              }}
                            />
                          </span>
                        </button>
                      );
                    })()}

                    {/* Tarjeta 2 compacta: Vincular sucursales a un área matriz */}
                    {(() => {
                      const activoVincular = vinculosSedesAbierto || Boolean(areaGeneralSucursalesId) || Object.keys(vinculoSedeArea).length > 0;
                      return (
                        <button
                          type="button"
                          role="switch"
                          aria-checked={activoVincular}
                          onClick={() => {
                            const checked = !activoVincular;
                            setVinculosSedesAbierto(checked);
                            if (checked) {
                              setAreaGeneralColapsada(false);
                            } else if (areaGeneralSucursalesId) {
                              setAreaGeneralSucursalesId('');
                              setAreaGeneralColapsada(false);
                              void guardarAreaGeneralSucursales('');
                            }
                          }}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '10px',
                            padding: '8px 12px',
                            borderRadius: '8px',
                            border: activoVincular ? '1px solid #93c5fd' : '1px solid #e2e8f0',
                            background: activoVincular ? '#eff6ff' : '#ffffff',
                            cursor: 'pointer',
                            textAlign: 'left',
                            transition: 'border-color 0.15s ease, background-color 0.15s ease',
                          }}
                        >
                          <div style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: '2px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                              <span style={{ fontSize: '12.5px', fontWeight: 600, color: '#1e293b' }}>
                                Vincular sucursales a un área matriz
                              </span>
                              {sedesRaiz.length > 0 && activoVincular && (
                                <span style={{ fontSize: '10.5px', fontWeight: 600, color: '#1d4ed8', background: '#dbeafe', borderRadius: '999px', padding: '1px 6px' }}>
                                  {`${Object.keys(vinculoSedeArea).length} de ${sedesRaiz.length} adscritas`}
                                </span>
                              )}
                            </div>
                            <span style={{ fontSize: '11px', color: '#64748b', lineHeight: 1.35 }}>
                              {activoVincular
                                ? 'Elige a qué área de la Sede Principal pertenece cada sucursal.'
                                : 'Apagado: operan con jerarquía propia bajo la organización.'}
                            </span>
                          </div>
                          <span
                            aria-hidden="true"
                            style={{
                              width: '32px',
                              height: '18px',
                              borderRadius: '999px',
                              background: activoVincular ? '#2563eb' : '#cbd5e1',
                              padding: '2px',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: activoVincular ? 'flex-end' : 'flex-start',
                              flexShrink: 0,
                              transition: 'background-color 0.15s ease',
                            }}
                          >
                            <span
                              style={{
                                width: '14px',
                                height: '14px',
                                borderRadius: '999px',
                                background: '#ffffff',
                                boxShadow: '0 1px 2px rgba(15, 23, 42, 0.2)',
                              }}
                            />
                          </span>
                        </button>
                      );
                    })()}
                  </div>

                  {/* Selector de Área o gerencia general */}
                  {(vinculosSedesAbierto || Boolean(areaGeneralSucursalesId) || Object.keys(vinculoSedeArea).length > 0) && (
                    unidades.length === 0 ? (
                      <div style={{ fontSize: '12px', color: '#b45309', background: '#fffbeb', border: '1px solid #fde68a', borderRadius: '8px', padding: '7px 10px' }}>
                        Primero aplica la estructura de áreas en el <strong>Paso 1</strong> para poder asignar a qué área pertenecen.
                      </div>
                    ) : areaGeneralColapsada && areaGeneralSucursalesId ? (
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '10px',
                          padding: '7px 10px',
                          borderRadius: '8px',
                          background: '#ffffff',
                          border: '1px solid #e2e8f0',
                          fontSize: '12.5px',
                        }}
                      >
                        <span style={{ color: '#475569' }}>
                          Adscritas por defecto a:{' '}
                          <strong style={{ color: '#0f172a' }}>
                            {(() => {
                              const u = unidades.find((x) => x.id === areaGeneralSucursalesId);
                              return u ? `${u.ruta ? `${u.ruta} · ` : ''}${u.alias || u.nombre_estandar}` : 'Área seleccionada';
                            })()}
                          </strong>
                        </span>
                        <button
                          type="button"
                          onClick={() => setAreaGeneralColapsada(false)}
                          style={{ border: 'none', background: 'transparent', color: '#2563eb', fontSize: '12px', fontWeight: 600, cursor: 'pointer', padding: '2px 6px' }}
                        >
                          Cambiar
                        </button>
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                        <span style={{ fontSize: '12px', fontWeight: 600, color: '#475569' }}>
                          Área o gerencia general a la que están adscritas
                        </span>
                        <SelectEstilizado
                          value={areaGeneralSucursalesId}
                          placeholder="Sin área general (asignar por sucursal)"
                          searchable
                          searchPlaceholder="Buscar área..."
                          options={[
                            { value: '', label: 'Sin área general (asignar por sucursal)' },
                            ...unidades.map((u) => ({
                              value: u.id,
                              label: u.alias || u.nombre_estandar,
                              ...(u.ruta ? { badge: u.ruta } : {}),
                              nivel: u.nivel,
                              parentValue: u.parentUnitId,
                            })),
                          ]}
                          onChange={(areaId) => {
                            setAreaGeneralSucursalesId(areaId);
                            if (areaId) setAreaGeneralColapsada(true);
                            void guardarAreaGeneralSucursales(areaId).then((res) => {
                              if (res.ok) {
                                setFeedback({
                                  type: 'ok',
                                  text: areaId
                                    ? 'Área de adscripción de sucursales guardada.'
                                    : 'Se limpió el área general de adscripción.',
                                });
                              }
                            });
                          }}
                        />
                      </div>
                    )
                  )}
                </div>

                {renderBarraFiltroSedes()}

              {(() => {
                const renderNodoEdicion = (sede: SedeRow, idx: number, nivel: number): React.ReactNode => {
                  const hijosRaw = hijosPorSede.get(sede.id) ?? [];
                  const hijos = hayFiltroSedeActivo && !coincideSede(sede)
                    ? hijosRaw.filter((h) => coincideSede(h) || tieneDescendienteCoincidente(h.id))
                    : hijosRaw;
                  const tieneHijos = hijos.length > 0;
                  const abierto = hayFiltroSedeActivo || Boolean(sedesAbiertas[`edit-${sede.id}`]);
                  const esEditando = sedeExternaEditId === sede.id && Boolean(sedeExternaDraft);
                  const puedeArrastrar = nivel === 1 && !hayFiltroSedeActivo && !esEditando;
                  const esDestinoDrop = puedeArrastrar && dragOverSedeId === sede.id && dragSedeId !== sede.id;
                  return (
                    <React.Fragment key={sede.id}>
                      <div
                        draggable={puedeArrastrar && !saving}
                        onDragStart={puedeArrastrar ? () => setDragSedeId(sede.id) : undefined}
                        onDragOver={puedeArrastrar ? (e) => { e.preventDefault(); if (dragOverSedeId !== sede.id) setDragOverSedeId(sede.id); } : undefined}
                        onDragLeave={puedeArrastrar ? () => { if (dragOverSedeId === sede.id) setDragOverSedeId(null); } : undefined}
                        onDrop={puedeArrastrar ? (e) => {
                          e.preventDefault();
                          if (dragSedeId && dragSedeId !== sede.id) {
                            handleReordenarSedeA(dragSedeId, idx);
                          }
                          setDragSedeId(null);
                          setDragOverSedeId(null);
                        } : undefined}
                        onDragEnd={puedeArrastrar ? () => { setDragSedeId(null); setDragOverSedeId(null); } : undefined}
                        style={{
                          marginLeft: `${nivel * 20}px`,
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '12px',
                          padding: '12px 14px',
                          borderRadius: '10px',
                          background: esDestinoDrop ? '#eff6ff' : '#ffffff',
                          border: esDestinoDrop ? '1.5px dashed #2563eb' : esEditando ? '1px solid #93c5fd' : '1px solid #e2e8f0',
                          opacity: dragSedeId === sede.id ? 0.55 : 1,
                          transition: 'border-color 0.15s ease, background 0.15s ease',
                        }}
                      >
                        <div style={{ display: 'flex', flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: '1 1 260px', minWidth: 0 }}>
                          {puedeArrastrar && (
                            <span
                              title="Arrastra para reordenar"
                              style={{ display: 'inline-flex', alignItems: 'center', color: '#94a3b8', cursor: 'grab', flexShrink: 0 }}
                            >
                              <GripVertical size={15} />
                            </span>
                          )}
                          {tieneHijos ? (
                            <button
                              type="button"
                              onClick={() => setSedesAbiertas((p) => ({ ...p, [`edit-${sede.id}`]: !p[`edit-${sede.id}`] }))}
                              style={{ border: 'none', background: 'transparent', padding: 0, cursor: 'pointer', display: 'inline-flex', color: '#64748b' }}
                              aria-label={`Expandir ${sede.nombre}`}
                            >
                              <ChevronRight size={15} style={{ transform: abierto ? 'rotate(90deg)' : 'none', transition: 'transform 0.15s ease' }} />
                            </button>
                          ) : (
                            <span style={{ width: '15px', flexShrink: 0 }} />
                          )}
                          <div style={{ width: '30px', height: '30px', borderRadius: '8px', background: '#f0f9ff', color: '#0284c7', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                            <Building size={15} />
                          </div>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0 }}>
                            <div style={{ fontSize: '13.5px', fontWeight: 600, color: '#0f172a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {sede.tipo_codigo === 'anexo' || nivel > 1 ? `Anexo · ${sede.nombre}` : `Sucursal ${idx + 1} · ${sede.nombre}`}
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '12.5px', color: '#64748b' }}>
                              <MapPin size={12} style={{ flexShrink: 0 }} />
                              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                {Array.from(new Set([sede.direccion, sede.distrito, sede.provincia, sede.departamento, sede.pais].filter(Boolean)))
                                  .join(' · ') || 'Sin dirección registrada'}
                              </span>
                            </div>
                          </div>
                        </div>
                        {nivel === 1 && (vinculosSedesAbierto || Boolean(areaGeneralSucursalesId) || Object.keys(vinculoSedeArea).length > 0) && unidades.length > 0 && (
                          <div style={{ flex: '1 1 220px', maxWidth: '280px', minWidth: '180px' }}>
                            <SelectEstilizado
                              value={vinculoSedeArea[sede.id] ?? areaGeneralSucursalesId ?? ''}
                              placeholder="Independiente (sin área asignada)"
                              searchable
                              searchPlaceholder="Buscar área..."
                              options={[
                                { value: '', label: 'Independiente (sin área asignada)' },
                                ...unidades.map((u) => ({
                                  value: u.id,
                                  label: u.alias || u.nombre_estandar,
                                  ...(u.ruta ? { badge: u.ruta } : {}),
                                  nivel: u.nivel,
                                  parentValue: u.parentUnitId,
                                })),
                              ]}
                              onChange={(areaId) => {
                                const siguiente = { ...vinculoSedeArea };
                                if (areaId) siguiente[sede.id] = areaId;
                                else delete siguiente[sede.id];
                                setVinculoSedeArea(siguiente);
                                void guardarVinculoSedeArea(siguiente).then((res) => {
                                  if (res.ok) {
                                    setFeedback({
                                      type: 'ok',
                                      text: `Vínculo de ${sede.nombre} guardado.`,
                                    });
                                  }
                                });
                              }}
                            />
                          </div>
                        )}
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', flexShrink: 0 }}>
                          {tieneHijos && (
                            <button
                              type="button"
                              onClick={() => setSedesAbiertas((p) => ({ ...p, [`edit-${sede.id}`]: !p[`edit-${sede.id}`] }))}
                              style={{ fontSize: '11.5px', fontWeight: 600, color: '#475569', background: '#f1f5f9', border: '1px solid #e2e8f0', borderRadius: '999px', padding: '4px 10px', cursor: 'pointer' }}
                            >
                              {hijos.length} {hijos.length === 1 ? 'anexo' : 'anexos'}
                            </button>
                          )}
                          {(() => {
                            const propias = areasPropiasPorSede[sede.id] ?? 0;
                            const totalPaso1 = unidades.length;
                            const heredables = unidades.filter(
                              (u) => u.unitType !== 'central' && !/^(auditor[ií]a interna|[oó]rgano de control institucional)$/i.test(u.nombre_estandar.trim()),
                            ).length;
                            const totalHeredable = heredables > 0 ? heredables : totalPaso1;
                            const hereda = replicarEstructuraSedes && propias === 0 && totalHeredable > 0;
                            const texto = sede.es_principal
                              ? `Matriz · ${totalPaso1} ${totalPaso1 === 1 ? 'área' : 'áreas'}`
                              : propias > 0
                                ? `${propias} ${propias === 1 ? 'área propia' : 'áreas propias'}`
                                : hereda
                                  ? `Hereda las ${totalHeredable} áreas del Paso 1`
                                  : replicarEstructuraSedes
                                    ? 'Sin áreas en el Paso 1'
                                    : 'Sin áreas asignadas';
                            const tono = sede.es_principal || propias > 0
                              ? { bg: '#eff6ff', border: '#bfdbfe', color: '#0369a1' }
                              : hereda
                                ? { bg: '#ecfdf5', border: '#a7f3d0', color: '#059669' }
                                : { bg: '#fffbeb', border: '#fde68a', color: '#b45309' };
                            return (
                              <span style={{ display: 'inline-flex', alignItems: 'center', padding: '4px 10px', borderRadius: '999px', background: tono.bg, border: `1px solid ${tono.border}`, fontSize: '12px', color: tono.color, fontWeight: 600 }}>
                                {texto}
                              </span>
                            );
                          })()}
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '4px 10px', borderRadius: '999px', background: '#ecfdf5', border: '1px solid #a7f3d0', fontSize: '12px', color: '#059669', fontWeight: 600 }}>
                            <CheckCircle2 size={13} />
                            <span>Registrada</span>
                          </span>
                          {nivel === 1 && !hayFiltroSedeActivo && sedesRaiz.length > 1 && (
                            <label
                              title={`Posición actual #${idx + 1} de ${sedesRaiz.length}. Escribe un número y presiona Enter para mover.`}
                              style={{
                                height: '34px',
                                padding: '0 8px',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '3px',
                                borderRadius: '8px',
                                border: '1px solid #cbd5e1',
                                background: '#f8fafc',
                                color: '#64748b',
                                fontSize: '12.5px',
                                fontWeight: 600,
                                boxSizing: 'border-box',
                              }}
                            >
                              <span>#</span>
                              <input
                                type="number"
                                min={1}
                                max={sedesRaiz.length}
                                disabled={saving}
                                key={`${sede.id}-${idx}`}
                                defaultValue={idx + 1}
                                aria-label={`Posición de ${sede.nombre}`}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    const val = parseInt((e.currentTarget as HTMLInputElement).value, 10);
                                    if (Number.isFinite(val)) {
                                      const clamped = Math.max(1, Math.min(sedesRaiz.length, val));
                                      handleReordenarSedeA(sede.id, clamped - 1);
                                    }
                                    (e.currentTarget as HTMLInputElement).blur();
                                  }
                                }}
                                onBlur={(e) => {
                                  const val = parseInt(e.currentTarget.value, 10);
                                  if (Number.isFinite(val)) {
                                    const clamped = Math.max(1, Math.min(sedesRaiz.length, val));
                                    if (clamped - 1 !== idx) {
                                      handleReordenarSedeA(sede.id, clamped - 1);
                                    }
                                  } else {
                                    e.currentTarget.value = String(idx + 1);
                                  }
                                }}
                                style={{
                                  width: '40px',
                                  border: 'none',
                                  background: 'transparent',
                                  color: '#0f172a',
                                  fontSize: '12.5px',
                                  fontWeight: 600,
                                  textAlign: 'center',
                                  outline: 'none',
                                  padding: 0,
                                }}
                              />
                            </label>
                          )}
                          {sede.tipo_codigo !== 'anexo' && nivel === 1 && (
                            <button
                              type="button"
                              className="cfg-action-btn"
                              onClick={() => abrirAltaAnexoPara(sede.id)}
                              title={`Agregar anexo a ${sede.nombre}`}
                            >
                              <Plus size={13} />
                              <span>Anexo</span>
                            </button>
                          )}
                          <button
                            type="button"
                            className="cfg-action-btn"
                            onClick={() => {
                              if (esEditando) {
                                setSedeExternaEditId(null);
                                setSedeExternaDraft(null);
                              } else {
                                setSedeExternaEditId(sede.id);
                                setSedeExternaDraft(sedeADatos(sede));
                                setTabEdicionSede('ubicacion');
                                setConfirmandoReplicarTodas(false);
                              }
                            }}
                          >
                            {esEditando ? <X size={13} /> : <Pencil size={13} />}
                            <span>{esEditando ? 'Cerrar' : 'Editar'}</span>
                          </button>
                          {confirmDeleteSedeId === sede.id ? (
                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '4px 8px', borderRadius: '8px', background: '#fef2f2', border: '1px solid #fecaca' }}>
                              <span style={{ fontSize: '12px', color: '#991b1b', fontWeight: 600 }}>¿Eliminar?</span>
                              <button
                                type="button"
                                disabled={saving}
                                onClick={() => void handleEliminarSede(sede)}
                                style={{ padding: '4px 10px', borderRadius: '6px', border: 'none', background: '#dc2626', color: '#ffffff', fontSize: '12px', fontWeight: 600, cursor: 'pointer' }}
                              >
                                Confirmar
                              </button>
                              <button
                                type="button"
                                disabled={saving}
                                onClick={() => setConfirmDeleteSedeId(null)}
                                style={{ padding: '4px 8px', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#ffffff', color: '#475569', fontSize: '12px', fontWeight: 500, cursor: 'pointer' }}
                              >
                                Cancelar
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              className="cfg-action-btn danger"
                              disabled={saving}
                              onClick={() => setConfirmDeleteSedeId(sede.id)}
                              title={`Eliminar ${sede.nombre}`}
                            >
                              <Trash2 size={13} />
                              <span>Eliminar</span>
                            </button>
                          )}
                        </div>
                        </div>
                        {esEditando && sedeExternaDraft && (
                          <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: '10px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '18px', borderBottom: '1px solid #e2e8f0' }} role="tablist">
                              <button
                                type="button"
                                role="tab"
                                aria-selected={tabEdicionSede === 'ubicacion'}
                                onClick={() => setTabEdicionSede('ubicacion')}
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '6px',
                                  padding: '7px 4px',
                                  border: 'none',
                                  borderBottom: tabEdicionSede === 'ubicacion' ? '2px solid #2563eb' : '2px solid transparent',
                                  marginBottom: '-1px',
                                  background: 'transparent',
                                  color: tabEdicionSede === 'ubicacion' ? '#1d4ed8' : '#64748b',
                                  fontSize: '12.5px',
                                  fontWeight: 600,
                                  cursor: 'pointer',
                                }}
                              >
                                <MapPin size={14} />
                                <span>Ubicación</span>
                              </button>
                              <button
                                type="button"
                                role="tab"
                                aria-selected={tabEdicionSede === 'jerarquia'}
                                onClick={() => {
                                  setTabEdicionSede('jerarquia');
                                  setConfirmandoReplicarTodas(false);
                                  void cargarAreasDeSede(sede.id);
                                }}
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '6px',
                                  padding: '7px 4px',
                                  border: 'none',
                                  borderBottom: tabEdicionSede === 'jerarquia' ? '2px solid #2563eb' : '2px solid transparent',
                                  marginBottom: '-1px',
                                  background: 'transparent',
                                  color: tabEdicionSede === 'jerarquia' ? '#1d4ed8' : '#64748b',
                                  fontSize: '12.5px',
                                  fontWeight: 600,
                                  cursor: 'pointer',
                                }}
                              >
                                <Layers size={14} />
                                <span>Jerarquía de áreas</span>
                              </button>
                            </div>

                            {tabEdicionSede === 'ubicacion' ? (
                              <form onSubmit={handleActualizarSedeExterna} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                <SedeUbicacionFields
                                  valor={sedeExternaDraft}
                                  onChange={(patch) => setSedeExternaDraft((prev) => (prev ? { ...prev, ...patch } : prev))}
                                  placeholderNombre={sede.tipo_codigo === 'anexo' || nivel > 1 ? 'Nombre del anexo' : 'Nombre de la sucursal'}
                                />
                                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                                  <button type="submit" className="btn-save" disabled={saving} style={{ alignSelf: 'flex-start' }}>
                                    <Check size={15} />
                                    <span>Aplicar al borrador</span>
                                  </button>
                                  <button
                                    type="button"
                                    disabled={saving}
                                    onClick={() => {
                                      setSedeExternaEditId(null);
                                      setSedeExternaDraft(null);
                                    }}
                                    style={{ padding: '7px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#ffffff', color: '#475569', fontSize: '12.5px', fontWeight: 500, cursor: 'pointer' }}
                                  >
                                    Cancelar
                                  </button>
                                </div>
                              </form>
                            ) : (
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                {cargandoAreasSede ? (
                                  <div style={{ fontSize: '12.5px', color: '#64748b', padding: '8px 0' }}>Cargando jerarquía de la sucursal…</div>
                                ) : areasSedeEdit.length === 0 && !replicarEstructuraSedes ? (
                                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap', padding: '10px 12px', borderRadius: '8px', background: '#f8fafc', border: '1px solid #e2e8f0' }}>
                                    <span style={{ fontSize: '12.5px', color: '#334155' }}>
                                      Esta sucursal aún no tiene áreas asignadas.
                                    </span>
                                    <button
                                      type="button"
                                      disabled={personalizandoSede === sede.id}
                                      onClick={() => void handlePersonalizarAreas(sede)}
                                      style={{ fontSize: '12px', fontWeight: 600, color: '#ffffff', background: '#2563eb', border: '1px solid #2563eb', borderRadius: '6px', padding: '6px 12px', cursor: 'pointer' }}
                                    >
                                      {personalizandoSede === sede.id ? 'Copiando…' : 'Copiar áreas de la matriz'}
                                    </button>
                                  </div>
                                ) : (() => {
                                  const listaMostrar = areasSedeEdit.length > 0 ? areasSedeEdit : construirAreasVirtuales();
                                  const hijosDe = new Map<string | null, typeof listaMostrar>();
                                  listaMostrar.forEach((a) => {
                                    const arr = hijosDe.get(a.parent_id) ?? [];
                                    arr.push(a);
                                    hijosDe.set(a.parent_id, arr);
                                  });
                                  const ordenadasPlanas: Array<{ item: (typeof listaMostrar)[number]; profundidad: number }> = [];
                                  const recorrer = (pid: string | null, prof: number) => {
                                    for (const h of hijosDe.get(pid) ?? []) {
                                      ordenadasPlanas.push({ item: h, profundidad: prof });
                                      recorrer(h.id, prof + 1);
                                    }
                                  };
                                  recorrer(null, 0);
                                  const pendientesNombres = Object.entries(aliasSedeEdits).filter(([id, val]) => {
                                    const orig = listaMostrar.find((a) => a.id === id);
                                    return orig && val.trim() !== '' && val.trim() !== orig.nombre;
                                  }).length;
                                  return (
                                    <>
                                      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                        {ordenadasPlanas.map(({ item, profundidad }) => (
                                          <div key={item.id} style={{ display: 'flex', alignItems: 'center', gap: '8px', paddingLeft: `${profundidad * 18}px` }}>
                                            {profundidad > 0 && <CornerDownRight size={13} color="#94a3b8" style={{ flexShrink: 0 }} />}
                                            <input
                                              type="text"
                                              value={aliasSedeEdits[item.id] ?? item.nombre}
                                              onChange={(e) => setAliasSedeEdits((prev) => ({ ...prev, [item.id]: e.target.value }))}
                                              style={{
                                                flex: 1,
                                                padding: '6px 10px',
                                                borderRadius: '6px',
                                                border: '1px solid #cbd5e1',
                                                fontSize: '12.5px',
                                                color: '#0f172a',
                                                fontWeight: profundidad === 0 ? 600 : 400,
                                              }}
                                            />
                                          </div>
                                        ))}
                                      </div>
                                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap', paddingTop: '6px' }}>
                                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                                          {pendientesNombres > 0 && (
                                            <button
                                              type="button"
                                              disabled={guardandoJerarquiaSede}
                                              onClick={() => void handleGuardarNombresSede(sede.id)}
                                              className="btn-save"
                                              style={{ fontSize: '12px', padding: '6px 12px' }}
                                            >
                                              <Check size={14} />
                                              <span>{guardandoJerarquiaSede ? 'Guardando…' : `Guardar nombres (${pendientesNombres})`}</span>
                                            </button>
                                          )}
                                          {confirmandoReplicarTodas ? (
                                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '4px 10px', borderRadius: '8px', background: '#eff6ff', border: '1px solid #bfdbfe' }}>
                                              <span style={{ fontSize: '12px', color: '#1e3a8a', fontWeight: 500 }}>¿Replicar a todas las sucursales?</span>
                                              <button
                                                type="button"
                                                disabled={guardandoJerarquiaSede}
                                                onClick={() => void handleReplicarJerarquiaATodas(sede.id)}
                                                style={{ fontSize: '12px', fontWeight: 600, color: '#ffffff', background: '#2563eb', border: 'none', borderRadius: '6px', padding: '4px 10px', cursor: 'pointer' }}
                                              >
                                                {guardandoJerarquiaSede ? 'Replicando…' : 'Confirmar'}
                                              </button>
                                              <button
                                                type="button"
                                                onClick={() => setConfirmandoReplicarTodas(false)}
                                                style={{ fontSize: '12px', color: '#475569', background: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '6px', padding: '4px 8px', cursor: 'pointer' }}
                                              >
                                                Cancelar
                                              </button>
                                            </div>
                                          ) : (
                                            <button
                                              type="button"
                                              disabled={guardandoJerarquiaSede}
                                              onClick={() => setConfirmandoReplicarTodas(true)}
                                              style={{ fontSize: '12px', fontWeight: 600, color: '#0369a1', background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '6px', padding: '6px 12px', cursor: 'pointer' }}
                                            >
                                              Replicar jerarquía a todas las sucursales
                                            </button>
                                          )}
                                        </div>
                                      </div>
                                    </>
                                  );
                                })()}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                      {tieneHijos && abierto && hijos.map((h, hi) => renderNodoEdicion(h, hi, nivel + 1))}
                    </React.Fragment>
                  );
                };
                return (
                  <>
                    {sedesRaizVisibles.map((sede, idx) => renderNodoEdicion(sede, idx, sede.tipo_codigo === 'anexo' ? 2 : 1))}
                    {renderPaginadorSedes()}
                  </>
                );
              })()}
              </div>

              {MOSTRAR_CONTADOR_SEDES && sedePrincipal && !mapaSedeCentralAbierto && cantidadGuardada !== null && Number(cantidadSedes) === cantidadGuardada && !registrandoExternas && cantidadGuardada > (1 + sedesRaiz.length) && (() => {
                const faltantes = cantidadGuardada - (1 + sedesRaiz.length);
                return (
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '10px',
                      padding: '14px',
                      borderRadius: '10px',
                      background: omitirRegistroExternas ? '#f8fafc' : '#f0fdf4',
                      border: `1px solid ${omitirRegistroExternas ? '#e2e8f0' : '#bbf7d0'}`,
                    }}
                  >
                    <div>
                      <div style={{ fontSize: '13.5px', fontWeight: 600, color: omitirRegistroExternas ? '#475569' : '#15803d' }}>
                        {omitirRegistroExternas ? 'Sucursales pendientes de registro' : 'Registro de sucursales'}
                      </div>
                      <div style={{ fontSize: '13px', color: omitirRegistroExternas ? '#64748b' : '#166534', marginTop: '4px' }}>
                        {faltantes === 1
                          ? 'Falta 1 sucursal por registrar para completar la cantidad indicada.'
                          : `Faltan ${faltantes} sucursales por registrar para completar la cantidad indicada.`}
                        {omitirRegistroExternas && ' Guardado para continuar después.'}
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className={omitirRegistroExternas ? undefined : 'btn-save'}
                        disabled={saving}
                        onClick={() => void handleGuardarCantidad(true)}
                        style={omitirRegistroExternas
                          ? { alignSelf: 'flex-start', padding: '7px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#ffffff', color: '#475569', fontSize: '12.5px', fontWeight: 500, cursor: 'pointer' }
                          : { alignSelf: 'flex-start' }}
                      >
                        {!omitirRegistroExternas && <Check size={15} />}
                        <span>Registrar ahora</span>
                      </button>
                      {!omitirRegistroExternas && (
                        <button
                          type="button"
                          disabled={saving}
                          onClick={handleContinuarDespues}
                          style={{ padding: '7px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#ffffff', color: '#475569', fontSize: '12.5px', fontWeight: 500, cursor: 'pointer' }}
                        >
                          Continuar después
                        </button>
                      )}
                    </div>
                  </div>
                );
              })()}

              {(editandoSedes || sedes.some((s) => s.id.startsWith('tmp-')) || dirtyUpdatedSedeIds.size > 0 || dirtyOrderSedes) && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', paddingTop: '6px' }}>
                  <button
                    type="button"
                    className="btn-save"
                    disabled={saving}
                    onClick={() => void handleGuardarTodoPaso1()}
                  >
                    <Check size={15} />
                    <span>
                      {saving
                        ? 'Guardando...'
                        : (() => {
                            const pendientes =
                              sedes.filter((s) => s.id.startsWith('tmp-')).length +
                              dirtyUpdatedSedeIds.size +
                              (dirtyOrderSedes ? 1 : 0);
                            return pendientes > 0 ? `Guardar cambios (${pendientes})` : 'Guardar cambios';
                          })()}
                    </span>
                  </button>
                </div>
              )}
            </>
          )}
        </div>
        )}
      </div>

      {/* Bloque 3: Paso 3 · Unidad Responsable de Proyectos */}
      {unidades.length > 0 && (
        <div className="cfg-card" style={{ gridColumn: '1 / -1' }}>
          <div
          className="card-header"
          style={{
            position: 'sticky',
            top: 0,
            zIndex: 10,
            background: '#ffffff',
            borderBottom: '1px solid #f1f5f9',
          }}
        >
            <div className="card-icon" style={{ background: '#eff6ff', color: '#2563eb' }}>
              <ShieldCheck size={18} />
            </div>
            <div style={{ flex: 1 }}>
              <h2>Paso 3 · Unidad Responsable de Proyectos</h2>
              <p>Selecciona el área responsable de liderar la gestión de proyectos en tu organización.</p>
            </div>
            {configGestion?.unidad_responsable_id && (
              <button
                type="button"
                onClick={() => setEditandoGobernanza((v) => !v)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '6px 12px',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
                  background: '#ffffff',
                  color: '#0f172a',
                  fontSize: '12.5px',
                  fontWeight: 500,
                  cursor: 'pointer',
                  flexShrink: 0,
                }}
              >
                {editandoGobernanza ? <X size={13} /> : <Pencil size={13} />}
                <span>{editandoGobernanza ? 'Cancelar' : 'Editar'}</span>
              </button>
            )}
          </div>

          {configGestion?.unidad_responsable_id && !editandoGobernanza ? (
            <div className="card-body">
              <div style={{ padding: '10px 12px', borderRadius: '8px', background: '#f8fafc', border: '1px solid #e2e8f0', fontSize: '13.5px', color: '#334155', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                <div>
                  <span style={{ color: '#64748b' }}>Área responsable: </span>
                  <span style={{ color: '#0f172a', fontWeight: 500 }}>
                    {unidades.find((u) => u.id === unidadResponsableId)?.alias ||
                      unidades.find((u) => u.id === unidadResponsableId)?.nombre_estandar ||
                      'Asignada'}
                  </span>
                </div>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '3px 10px', borderRadius: '999px', background: '#ecfdf5', border: '1px solid #a7f3d0', fontSize: '12px', color: '#059669', fontWeight: 600 }}>
                  <CheckCircle2 size={13} />
                  <span>Guardado</span>
                </span>
              </div>
            </div>
          ) : (
            <form onSubmit={handleGuardarGestion} className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <label style={{ fontSize: '13px', fontWeight: 600, color: '#334155', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                Unidad responsable
                <SelectEstilizado
                  value={unidadResponsableId}
                  placeholder="Selecciona un área"
                  searchable
                  searchPlaceholder="Buscar sede, unidad o área..."
                  options={unidades.map((u) => ({
                    value: u.id,
                    label: u.alias || u.nombre_estandar,
                    ...(u.ruta ? { badge: u.ruta } : {}),
                    nivel: u.nivel,
                    parentValue: u.parentUnitId,
                  }))}
                  onChange={(val) => setUnidadResponsableId(val)}
                />
              </label>

              <button type="submit" className="btn-save" disabled={guardandoGestion} style={{ alignSelf: 'flex-start' }}>
                <Check size={15} />
                <span>{guardandoGestion ? 'Guardando...' : configGestion?.unidad_responsable_id ? 'Actualizar área responsable' : 'Guardar área responsable'}</span>
              </button>
            </form>
          )}
        </div>
      )}

      {/* Bloque 4: Paso 4 · Gobernanza y Asignación de Tareas (tarjeta independiente) */}
      {MOSTRAR_PASO_4_ALCANCE && unidades.length > 0 && (
        <div className="cfg-card" style={{ gridColumn: '1 / -1' }}>
          <div
          className="card-header"
          style={{
            position: 'sticky',
            top: 0,
            zIndex: 10,
            background: '#ffffff',
            borderBottom: '1px solid #f1f5f9',
          }}
        >
            <div className="card-icon" style={{ background: '#eff6ff', color: '#2563eb' }}>
              <Layers size={18} />
            </div>
            <div style={{ flex: 1 }}>
              <h2>Paso 4 · Alcance y Permisos del Área Responsable</h2>
              <p>
                Define hasta dónde puede coordinar y asignar tareas{' '}
                <strong>
                  {unidades.find((u) => u.id === unidadResponsableId)?.alias ||
                    unidades.find((u) => u.id === unidadResponsableId)?.nombre_estandar ||
                    'el área responsable'}
                </strong>{' '}
                con las demás áreas y sedes.
              </p>
            </div>
            {configGestion?.unidad_responsable_id && (
              <button
                type="button"
                onClick={() => setEditandoPaso4((v) => !v)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '6px 12px',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
                  background: '#ffffff',
                  color: '#0f172a',
                  fontSize: '12.5px',
                  fontWeight: 500,
                  cursor: 'pointer',
                  flexShrink: 0,
                }}
              >
                {editandoPaso4 ? <X size={13} /> : <Pencil size={13} />}
                <span>{editandoPaso4 ? 'Cancelar' : 'Editar'}</span>
              </button>
            )}
          </div>

          {configGestion?.unidad_responsable_id && !editandoPaso4 ? (
            <div className="card-body">
              <div style={{ padding: '10px 12px', borderRadius: '8px', background: '#f8fafc', border: '1px solid #e2e8f0', fontSize: '13.5px', color: '#334155', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                <div>
                  <span style={{ color: '#64748b' }}>Asignación de tareas: </span>
                  <span style={{ color: '#0f172a', fontWeight: 500 }}>
                    {alcanceAsignacion === 'todas'
                      ? 'A todas las áreas y sedes de la organización'
                      : alcanceAsignacion === 'autorizadas'
                        ? 'Solo a las áreas y sedes autorizadas en cada proyecto'
                        : 'Solo dentro de su propia área'}
                  </span>
                </div>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '3px 10px', borderRadius: '999px', background: '#ecfdf5', border: '1px solid #a7f3d0', fontSize: '12px', color: '#059669', fontWeight: 600 }}>
                  <CheckCircle2 size={13} />
                  <span>Guardado</span>
                </span>
              </div>
            </div>
          ) : (
            <form onSubmit={handleGuardarGestion} className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <label style={{ fontSize: '13px', fontWeight: 600, color: '#334155', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                ¿A qué áreas o sedes puede asignar tareas el área responsable?
                <SelectEstilizado
                  value={alcanceAsignacion}
                  options={[
                    { value: 'ninguna', label: 'Solo dentro de su propia área (no asigna a otras)' },
                    { value: 'autorizadas', label: 'Solo a las áreas y sedes autorizadas en cada proyecto' },
                    { value: 'todas', label: 'A todas las áreas y sedes de la organización' },
                  ]}
                  onChange={(val) => setAlcanceAsignacion(val as 'ninguna' | 'autorizadas' | 'todas')}
                />
              </label>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', padding: '12px 14px', borderRadius: '8px', background: '#f8fafc', border: '1px solid #e2e8f0' }}>
                <span style={{ fontSize: '12.5px', fontWeight: 600, color: '#334155' }}>
                  Acciones habilitadas para el área responsable en otras sedes o áreas:
                </span>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', fontSize: '13px', color: '#0f172a' }}>
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                    <input type="checkbox" style={{ accentColor: '#2563eb' }} checked={puedeDarSeguimiento} onChange={(e) => setPuedeDarSeguimiento(e.target.checked)} /> Dar seguimiento a avances
                  </label>
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                    <input type="checkbox" style={{ accentColor: '#2563eb' }} checked={puedeProgramarReuniones} onChange={(e) => setPuedeProgramarReuniones(e.target.checked)} /> Programar reuniones
                  </label>
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                    <input type="checkbox" style={{ accentColor: '#2563eb' }} checked={puedeGestionarParticipantes} onChange={(e) => setPuedeGestionarParticipantes(e.target.checked)} /> Gestionar participantes
                  </label>
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                    <input type="checkbox" style={{ accentColor: '#2563eb' }} checked={puedeSolicitarInformacion} onChange={(e) => setPuedeSolicitarInformacion(e.target.checked)} /> Solicitar información y entregables
                  </label>
                </div>
              </div>

              <button type="submit" className="btn-save" disabled={guardandoGestion} style={{ alignSelf: 'flex-start' }}>
                <Check size={15} />
                <span>{guardandoGestion ? 'Guardando...' : 'Guardar permisos'}</span>
              </button>
            </form>
          )}
        </div>
      )}

    </div>
  );
};

export default OrganizacionTab;
