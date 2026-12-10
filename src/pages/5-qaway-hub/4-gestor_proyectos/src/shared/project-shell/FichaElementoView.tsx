// @ts-nocheck
import {
  ArrowLeft,
  Building2,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  Image as ImageIcon,
  Layers3,
  Link2,
  ListChecks,
  MapPin,
  Package,
  Paperclip,
  Plus,
  Presentation,
  Save,
  Trash2,
  UserRound,
} from 'lucide-react';
import { useNavigate, useLocation } from 'react-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { AttachmentItem, DeliverableItem, Item, Status } from '../../modules/cronograma/CronogramaView';
import { OFFICIAL_WBS_DEPENDENCIES } from '../../modules/cronograma/CronogramaView';
import { PROJECT_PHASES_CATALOG } from '../cronograma-core/edtPmbokModel';
import { listarTiposDependenciaGestor, listarEstadosEntregableGestor } from '../../services/gpCatalogosService';
import { upsertCronogramaItemInSupabase, deleteCronogramaItemFromSupabase } from '../../services/gestorCronogramaService';
import { guardarTareasGp, leerTareasGp } from '../../services/gpTareasService';
import AppDatePicker from './AppDatePicker';
import AppSelect from './AppSelect';
import EdtTreePopover from './EdtTreePopover';
import FichaShell, { type FichaMetaItem } from './FichaShell';
import { useModoSync } from './useModoSync';
import '../workspace.css';

/* Tipos que viven solo en CronogramaGanttView: se replican aquí para no importar
   módulo pesado. El matching de tareas es compatible con getLinkedTasksSummary. */
type StatusOption = Status;

const STATUS_OPTIONS: StatusOption[] = ['Cumple', 'En curso', 'En proceso', 'Con retraso', 'Pendiente'];

/** Etiquetas de tipo EDT para vista de detalle (taxonomía vigente). */
const KIND_LABELS: Record<string, string> = {
  COMPONENTE: 'Componente',
  PRODUCTO: 'Producto',
  ENTREGABLE: 'Entregable',
  PAQUETE_TRABAJO: 'Paquete de trabajo',
  HITO: 'Hito',
};

const DELIVERABLE_ICONS: Record<string, typeof FileText> = {
  document: FileText,
  spreadsheet: FileSpreadsheet,
  presentation: Presentation,
  link: FileText,
  physical: Package,
};

const DAY_MS = 86400000;

const fmtDate = (iso?: string) => {
  if (!iso || !/^\d{4}-\d{2}-\d{2}/.test(iso)) return new Date(iso || '').toLocaleDateString() || '';
  const [y, m, d] = iso.slice(0, 10).split('-');
  return `${d}/${m}/${y}`;
};

const durationDays = (start?: string, end?: string) => {
  if (!start || !end || !/^\d{4}-\d{2}-\d{2}/.test(start) || !/^\d{4}-\d{2}-\d{2}/.test(end)) return 0;
  const days = Math.round((new Date(`${end}T12:00:00`).getTime() - new Date(`${start}T12:00:00`).getTime()) / DAY_MS) + 1;
  return Math.max(1, days);
};

const statusClass = (status?: string) =>
  status === 'Cumple' || status === 'Completado' ? 'complete'
  : status === 'En proceso' || status === 'En curso' ? 'progress'
  : status === 'Con retraso' ? 'late'
  : 'pending';

// Compatibilidad con getLinkedTasksSummary: match por hito/código del elemento
const linkTasks = (item: Item, rawTasks: any[]) => {
  const itemLabel = `${item.code ? (item.code.endsWith('.') ? item.code : `${item.code} `) : ''}${item.name}`.trim().toLowerCase();
  const itemName = (item.name || '').trim().toLowerCase();
  const itemId = (item.id || '').trim().toLowerCase();
  const itemCode = (item.code || '').trim().toLowerCase();
  return rawTasks.filter((t) => {
    if (!t || !t.milestone || t.milestone === '—' || t.milestone === '-') return false;
    const m = String(t.milestone).trim().toLowerCase();
    if (m === itemLabel || m === itemName || m === itemId) return true;
    if (itemCode && m.startsWith(itemCode)) return true;
    return itemCode.length > 2 && m.includes(itemCode);
  });
};

export default function FichaElementoView() {
  const navigate = useNavigate();
  const location = useLocation();
  // La app no monta <Route> reales: el shell renderiza leyendo el pathname,
  // así que el ID se extrae directamente de la URL.
  const elementoId = useMemo(() => {
    const parts = location.pathname.split('/').filter(Boolean);
    return parts.length > 0 ? decodeURIComponent(parts[parts.length - 1]) : '';
  }, [location.pathname]);

  const [itemsVersion, setItemsVersion] = useState(0);
  const [tasksVersion, setTasksVersion] = useState(0);
  const [allTasks, setAllTasks] = useState<any[]>([]);

  const { item, allEntries, projectId } = useMemo(() => {
    const fallbackCatalog: Item[] = [];
    const queryPid = new URLSearchParams(location.search).get('projectId') || '';
    const flatten = (entries: Item[]): Item[] => entries.flatMap((entry) => [entry, ...(entry.children ? flatten(entry.children) : [])]);
    try {
      const candidateKeys: string[] = [];
      if (queryPid) {
        candidateKeys.push(`qaway-gantt-items-${queryPid}-maestro`, `qaway-gantt-items-${queryPid}`);
      }
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith('qaway-gantt-items-') && !candidateKeys.includes(k)) {
          if (k.endsWith('-maestro')) {
            candidateKeys.unshift(k);
          } else {
            candidateKeys.push(k);
          }
        }
      }
      for (const key of candidateKeys) {
        const raw = localStorage.getItem(key);
        if (!raw) continue;
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const flat = flatten(parsed as Item[]);
          const match = flat.find((entry: Item) => String(entry.id) === String(elementoId));
          if (match) {
            const derivedPid = key.replace(/^qaway-gantt-items-/, '').replace(/-maestro$/, '');
            return { item: match, allEntries: flat, projectId: queryPid || derivedPid };
          }
        }
      }
    } catch {
      // Fallback abajo
    }
    const flatFallback = flatten(fallbackCatalog as Item[]);
    const match = flatFallback.find((entry: Item) => String(entry.id) === String(elementoId));
    return { item: match, allEntries: flatFallback, projectId: queryPid };
  }, [elementoId, location.search, itemsVersion]);

  /* Pestañas derivadas de la configuración REAL del elemento */
  const [tab, setTab] = useState<'config' | 'paquetes' | 'entregables' | 'evidencias' | 'dependencias' | 'tareas'>('config');
  const [tiposDepMap, setTiposDepMap] = useState<Record<string, string>>({
    FS: 'Fin a comienzo',
    SS: 'Comienzo a comienzo',
    FF: 'Fin a fin',
    SF: 'Comienzo a fin',
  });
  const [estadosEntregableMap, setEstadosEntregableMap] = useState<Record<string, string>>({
    pendiente: 'Pendiente',
    en_proceso: 'En proceso',
    aprobado: 'Aprobado',
    rechazado: 'Rechazado',
    completado: 'Completado',
  });
  useEffect(() => {
    let cancelado = false;
    listarTiposDependenciaGestor().then((res) => {
      if (cancelado || res.estado !== 'lista') return;
      const mapa: Record<string, string> = {};
      for (const v of res.valores) {
        mapa[v.codigo] = v.alias || v.nombre;
      }
      setTiposDepMap((prev) => ({ ...prev, ...mapa }));
    });
    listarEstadosEntregableGestor().then((res) => {
      if (cancelado || res.estado !== 'lista') return;
      const mapa: Record<string, string> = {};
      for (const v of res.valores) {
        mapa[v.codigo] = v.alias || v.nombre;
      }
      setEstadosEntregableMap((prev) => ({ ...prev, ...mapa }));
    });
    return () => { cancelado = true; };
  }, []);
  const childEntries = useMemo(
    () => allEntries.filter((x) => x.parentId === item?.id),
    [allEntries, item]
  );
  useEffect(() => {
    if (!projectId) {
      setAllTasks([]);
      return;
    }
    let cancelado = false;
    void leerTareasGp(projectId)
      .then((tareas) => {
        if (!cancelado) setAllTasks(Array.isArray(tareas) ? tareas : []);
      })
      .catch((err) => {
        console.warn('[FichaElemento] no se pudieron cargar tareas:', err);
        if (!cancelado) setAllTasks([]);
      });
    return () => { cancelado = true; };
  }, [projectId, tasksVersion]);

  const linkedTasks = useMemo(() => {
    if (!item) return [];
    return linkTasks(item, allTasks);
  }, [item, allTasks]);
  const dependencies = useMemo(() => {
    if (!item) return [] as { id: string; name: string; code: string }[];
    const depIds = item.dependencies?.length ? item.dependencies : (OFFICIAL_WBS_DEPENDENCIES[item.id] || []);
    return depIds
      .map((depId) => {
        const dep = allEntries.find((x) => String(x.id) === String(depId));
        return dep ? { id: dep.id, name: dep.name, code: dep.code } : { id: depId, name: '', code: '' };
      });
  }, [item, allEntries]);
  const faseName = useMemo(() => {
    if (!item?.faseId) return '';
    const fase = PROJECT_PHASES_CATALOG.find((f) => f.id === item.faseId);
    return fase?.name || (item.faseId as string);
  }, [item]);

  /* Edición real: los cambios se persisten bajo la misma llave del cronograma */
  const [form, setForm] = useState(() => ({
    name: item?.name || '',
    description: item?.description || '',
    status: (item?.status || 'Pendiente') as StatusOption,
    progress: typeof item?.progress === 'number' ? item.progress : 0,
    gestor: item?.gestor || '',
    entidadResponsable: item?.entidadResponsable || '',
    start: item?.start || '',
    end: item?.end || '',
    baselineStart: item?.baselineStart || '',
    baselineEnd: item?.baselineEnd || '',
    faseId: (item?.faseId as string) || '',
    parentId: item?.parentId || '',
    deliverable: item?.deliverable || '',
    region: item?.region || '',
    sede: item?.sede || '',
    distrito: item?.distrito || '',
    isDeliverableNode: item?.edtType === 'ENTREGABLE',
  }));
  const [savedFlash, setSavedFlash] = useState(false);
  const [unsavedAlertOpen, setUnsavedAlertOpen] = useState(false);
  const [pendingNavAction, setPendingNavAction] = useState<(() => void) | null>(null);
  const [edtPickerOpen, setEdtPickerOpen] = useState(false);
  const [newChildName, setNewChildName] = useState('');
  const [newDelivName, setNewDelivName] = useState('');
  const [newDelivType, setNewDelivType] = useState<'document' | 'spreadsheet' | 'presentation' | 'link' | 'physical'>('document');
  const [newAttachName, setNewAttachName] = useState('');
  const [newAttachUrl, setNewAttachUrl] = useState('');
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [heroStatusOpen, setHeroStatusOpen] = useState(false);
  const heroStatusRef = useRef<HTMLDivElement>(null);

  const modoSync = useModoSync();
  const pendingSyncIdsRef = useRef<Set<string>>(new Set());
  const pendingTasksRef = useRef<any[] | null>(null);
  const [pendingManualCount, setPendingManualCount] = useState(0);

  const buildSnapshot = (f: typeof form) => JSON.stringify(f);
  const [initialFormSnapshot, setInitialFormSnapshot] = useState(() => buildSnapshot(form));
  const isDirty = buildSnapshot(form) !== initialFormSnapshot || pendingManualCount > 0;

  useEffect(() => {
    if (!heroStatusOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (heroStatusRef.current && !heroStatusRef.current.contains(e.target as Node)) {
        setHeroStatusOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setHeroStatusOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onKey);
    };
  }, [heroStatusOpen]);

  const availableGestores = useMemo(() => {
    const names = new Set<string>();
    allEntries.forEach((e) => {
      if (e.gestor && e.gestor !== 'Sin asignar') names.add(e.gestor.trim());
      if (Array.isArray(e.gestores)) {
        e.gestores.forEach((g) => {
          if (g && g !== 'Sin asignar') names.add(String(g).trim());
        });
      }
    });
    if (form.gestor && form.gestor !== 'Sin asignar') names.add(form.gestor.trim());
    return Array.from(names).sort((a, b) => a.localeCompare(b));
  }, [allEntries, form.gestor]);

  useEffect(() => {
    setTab('config');
  }, [elementoId]);
  useEffect(() => {
    const nextForm = {
      name: item?.name || '',
      description: item?.description || '',
      status: (item?.status || 'Pendiente') as StatusOption,
      progress: typeof item?.progress === 'number' ? item.progress : 0,
      gestor: item?.gestor || '',
      entidadResponsable: item?.entidadResponsable || '',
      start: item?.start || '',
      end: item?.end || '',
      baselineStart: item?.baselineStart || '',
      baselineEnd: item?.baselineEnd || '',
      faseId: (item?.faseId as string) || '',
      parentId: item?.parentId || '',
      deliverable: item?.deliverable || '',
      region: item?.region || '',
      sede: item?.sede || '',
      distrito: item?.distrito || '',
      isDeliverableNode: item?.edtType === 'ENTREGABLE',
    };
    setForm(nextForm);
    setInitialFormSnapshot(JSON.stringify(nextForm));
  }, [item?.id]);

  if (!item) {
    return <main className="gantt-element-page">
      <button className="btn secondary" onClick={() => navigate('/hub/gestor_proyectos/proyecto')}><ArrowLeft size={15} /> Volver al cronograma</button>
      <h1>Elemento no encontrado</h1>
    </main>;
  }

  const wbsType = item.wbsNodeType || item.edtType || (childEntries.length > 0 ? (item.parentId ? 'PRODUCTO' : 'COMPONENTE') : 'PAQUETE_TRABAJO');
  const kindLabel = KIND_LABELS[wbsType] || 'Componente';
  const isRollupNode = childEntries.length > 0 || wbsType === 'COMPONENTE';
  const duration = durationDays(form.start || item.start, form.end || item.end);

  const persistItems = (mutate: (list: Item[]) => Item[], syncItemIds?: string | string[], forceImmediateSync = false) => {
    try {
      const pid = projectId;
      const maestroKey = `qaway-gantt-items-${pid}-maestro`;
      const baseKey = `qaway-gantt-items-${pid}`;
      const targetKey = localStorage.getItem(maestroKey) ? maestroKey : baseKey;
      const raw = localStorage.getItem(targetKey);
      const current = raw && Array.isArray(JSON.parse(raw)) && JSON.parse(raw).length > 0 ? (JSON.parse(raw) as Item[]) : [];
      const next = mutate(current.map((x) => ({ ...x })));
      localStorage.setItem(targetKey, JSON.stringify(next));
      setItemsVersion((v) => v + 1);
      window.dispatchEvent(new CustomEvent('qaway-gantt-items-updated', { detail: { projectId: pid, items: next } }));
      if (pid && syncItemIds) {
        const ids = Array.isArray(syncItemIds) ? syncItemIds : [syncItemIds];
        if (modoSync === 'manual' && !forceImmediateSync) {
          ids.forEach((id) => pendingSyncIdsRef.current.add(String(id)));
          setPendingManualCount(pendingSyncIdsRef.current.size + (pendingTasksRef.current ? 1 : 0));
        } else {
          ids.forEach((id) => {
            const updated = next.find((x) => String(x.id) === String(id));
            if (updated) {
              void upsertCronogramaItemInSupabase(pid, updated as any).catch((err) => {
                console.warn('[FichaElemento] no se pudo sincronizar item:', err);
              });
            }
          });
        }
      }
      return true;
    } catch {
      return false;
    }
  };

  const handleProgressChange = (nextPct: number) => {
    const clamped = Math.max(0, Math.min(100, Math.round(nextPct)));
    const nextStatus: StatusOption = clamped >= 100 ? 'Cumple' : clamped === 0 ? 'Pendiente' : 'En proceso';
    setForm((prev) => ({ ...prev, progress: clamped, status: nextStatus }));
    persistItems(
      (list) => list.map((x) => (String(x.id) === String(item.id) ? { ...x, progress: clamped, status: nextStatus } : x)),
      item.id
    );
  };

  const handleStatusChange = (nextStatus: StatusOption) => {
    setForm((prev) => {
      let nextProgress = prev.progress;
      if (nextStatus === 'Pendiente') nextProgress = 0;
      else if (nextStatus === 'Cumple' || nextStatus === 'Completado') nextProgress = 100;
      else if ((nextStatus === 'En proceso' || nextStatus === 'En curso') && (nextProgress === 0 || nextProgress === 100)) {
        nextProgress = 50;
      }
      return { ...prev, status: nextStatus, progress: nextProgress };
    });
  };

  const handleSave = () => {
    const selectedFase = PROJECT_PHASES_CATALOG.find((f) => f.id === form.faseId);
    const idsToFlush = Array.from(new Set([...pendingSyncIdsRef.current, String(item.id)]));
    const ok = persistItems(
      (list) => list.map((x) => (String(x.id) === String(item.id) ? {
        ...x,
        name: form.name.trim() || x.name,
        description: form.description,
        status: form.status,
        progress: form.progress,
        gestor: form.gestor.trim() || undefined,
        gestores: form.gestor.trim() ? [form.gestor.trim()] : x.gestores,
        entidadResponsable: form.entidadResponsable.trim() || undefined,
        start: form.start || x.start,
        end: form.end || x.end,
        baselineStart: form.baselineStart || undefined,
        baselineEnd: form.baselineEnd || undefined,
        faseId: form.faseId || null,
        phase: selectedFase ? `${selectedFase.code} · ${selectedFase.name}` : x.phase,
        parentId: form.parentId || undefined,
        deliverable: form.deliverable.trim() || undefined,
        region: form.region.trim() || undefined,
        sede: form.sede.trim() || undefined,
        distrito: form.distrito.trim() || undefined,
        edtType: form.isDeliverableNode ? 'ENTREGABLE' : (x.edtType === 'ENTREGABLE' ? undefined : x.edtType),
      } : x)),
      idsToFlush,
      true,
    );
    if (projectId && pendingTasksRef.current) {
      const tasksToSave = pendingTasksRef.current;
      pendingTasksRef.current = null;
      void guardarTareasGp(projectId, tasksToSave).catch((err) => {
        console.warn('[FichaElemento] no se pudieron guardar tareas pendientes:', err);
        setTasksVersion((v) => v + 1);
      });
    }
    if (ok) {
      pendingSyncIdsRef.current.clear();
      setPendingManualCount(0);
      setInitialFormSnapshot(buildSnapshot(form));
      setSavedFlash(true);
      window.setTimeout(() => setSavedFlash(false), 2600);
    }
  };

  const handleDelete = () => {
    if (!window.confirm(`¿Eliminar «${item.name}» del cronograma? Esta acción no se puede deshacer.`)) return;
    const childIds = allEntries.filter((x) => String(x.parentId) === String(item.id)).map((x) => String(x.id));
    const ok = persistItems(
      (list) => list
        .filter((x) => String(x.id) !== String(item.id))
        .map((x) => (String(x.parentId) === String(item.id) ? ({ ...x, parentId: undefined }) : x)),
      childIds,
      true,
    );
    if (projectId) {
      void deleteCronogramaItemFromSupabase(projectId, String(item.id)).catch((err) => {
        console.warn('[FichaElemento] no se pudo eliminar item en Supabase:', err);
      });
    }
    if (ok) navigate('/hub/gestor_proyectos/proyecto');
  };

  const openChild = (childId: string) => navigate(`/hub/gestor_proyectos/proyecto/elemento/${encodeURIComponent(childId)}`);

  const statusCounts = {
    completados: childEntries.filter((c) => c.status === 'Completado' || c.status === 'Cumple').length,
    ejecucion: childEntries.filter((c) => c.status === 'En proceso' || c.status === 'En curso').length,
    pendientes: childEntries.filter((c) => c.status === 'Pendiente').length,
    retraso: childEntries.filter((c) => c.status === 'Con retraso').length,
  };

  const counts = {
    paquetes: childEntries.length,
    entregables: item.deliverables?.length || 0,
    evidencias: item.attachments?.length || 0,
    dependencias: dependencies.length,
    tareas: linkedTasks.length,
  };

  const tabs: Array<{ id: typeof tab; label: string; count?: number }> = [
    { id: 'config', label: 'Configuración' },
    { id: 'paquetes', label: 'Paquetes de trabajo', count: counts.paquetes },
    { id: 'entregables', label: 'Entregables', count: counts.entregables },
    { id: 'evidencias', label: 'Evidencias', count: counts.evidencias },
    { id: 'dependencias', label: 'Dependencias', count: counts.dependencias },
    { id: 'tareas', label: 'Tareas vinculadas', count: counts.tareas },
  ];

  const emptyBox = (what: string) => <p className="gantt-element-empty">No hay {what} registrados para este elemento.</p>;

  const performGoBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate('/hub/gestor_proyectos/proyecto');
    }
  };

  const navigateWithGuard = (action: () => void) => {
    if (isDirty) {
      setPendingNavAction(() => action);
      setUnsavedAlertOpen(true);
      return;
    }
    action();
  };

  const goBack = () => navigateWithGuard(performGoBack);
  const goForward = () => navigateWithGuard(() => navigate(1));

  const heroMetaItems: FichaMetaItem[] = [
    {
      id: 'fase',
      icon: <Layers3 size={14} />,
      label: 'Fase',
      value: faseName || 'General',
    },
    {
      id: 'region',
      icon: <MapPin size={14} />,
      label: 'Región / Sede',
      value: item.region || item.sede || 'Todas las regiones',
    },
    {
      id: 'entidad',
      icon: <Building2 size={14} />,
      label: 'Entidad responsable',
      value: form.entidadResponsable || 'Sede / unidad',
    },
    {
      id: 'responsable',
      icon: <UserRound size={14} />,
      label: 'Responsable',
      value: form.gestor || 'Sin asignar',
    },
    {
      id: 'paquetes',
      icon: <Package size={14} />,
      label: 'Paquetes / Hijos',
      value: `${childEntries.length} (${statusCounts.completados} completados)`,
    },
    {
      id: 'estado',
      icon: <CheckCircle2 size={14} />,
      label: 'Estado',
      value: (
        <div ref={heroStatusRef} className="filter-dropdown-wrap" style={{ position: 'relative', display: 'inline-block' }}>
          <button
            type="button"
            className={`status-pill-solid ${statusClass(form.status)}`}
            style={{ border: 'none', cursor: 'pointer' }}
            onClick={(e) => {
              e.stopPropagation();
              setHeroStatusOpen((v) => !v);
            }}
            aria-expanded={heroStatusOpen}
            title="Cambiar estado del elemento"
          >
            <span>{form.status}</span>
            <ChevronDown size={11} style={{ transform: heroStatusOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s ease' }} />
          </button>
          {heroStatusOpen && (
            <div
              className="filter-card-popover"
              style={{
                position: 'absolute',
                top: 'calc(100% + 6px)',
                left: 0,
                width: '180px',
                zIndex: 9999,
                background: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: '10px',
                padding: '6px',
                boxShadow: '0 12px 28px rgba(15, 23, 42, 0.14)',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="filter-popover-title">Estado de avance</div>
              {STATUS_OPTIONS.map((st) => {
                const isSelected = form.status === st;
                return (
                  <button
                    key={st}
                    type="button"
                    className={`filter-item-btn ${isSelected ? 'selected' : ''}`}
                    style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '7px 9px', borderRadius: '7px' }}
                    onClick={() => {
                      handleStatusChange(st);
                      persistItems((list) =>
                        list.map((x) => {
                          if (String(x.id) !== String(item.id)) return x;
                          let nextProgress = x.progress;
                          if (!isRollupNode) {
                            if (st === 'Pendiente') nextProgress = 0;
                            else if (st === 'Cumple' || st === 'Completado') nextProgress = 100;
                            else if ((st === 'En proceso' || st === 'En curso') && (nextProgress === 0 || nextProgress === 100)) {
                              nextProgress = 50;
                            }
                          }
                          return { ...x, status: st, progress: nextProgress };
                        }),
                        item.id,
                      );
                      setHeroStatusOpen(false);
                    }}
                  >
                    <span className={`status-pill-solid ${statusClass(st)}`}>{st}</span>
                    {isSelected && <Check size={14} style={{ color: '#0066ff', flexShrink: 0 }} />}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      ),
    },
    {
      id: 'start',
      icon: <CalendarDays size={14} />,
      label: 'Fecha de inicio',
      value: fmtDate(form.start) || 'Sin definir',
    },
    {
      id: 'end',
      icon: <CalendarDays size={14} />,
      label: 'Fecha de fin',
      value: fmtDate(form.end) || 'Sin definir',
    },
    {
      id: 'duration',
      icon: <Clock size={14} />,
      label: 'Duración',
      value: `${duration} días`,
    },
  ];

  const coverAttachment = (item.attachments || []).find((a: AttachmentItem) =>
    Boolean(a?.url && /\.(png|jpe?g|webp|gif|svg)(\?.*)?$/i.test(a.url))
  );

  return (
    <>
    <FichaShell
      onBack={goBack}
      backLabel="Retroceder"
      onForward={goForward}
      forwardLabel="Avanzar"
      icon={<FolderOpen size={24} />}
      eyebrow={kindLabel}
      code={item.code || undefined}
      title={form.name || item.name}
      headerActions={
        <>
          {savedFlash && <em className="gantt-element-saved">Cambios guardados</em>}
          {isDirty && !savedFlash && <span className="ficha-dirty-badge">Cambios sin guardar</span>}
          <button
            type="button"
            className={`btn primary ${!isDirty ? 'ficha-btn-save-idle' : ''}`.trim()}
            disabled={!isDirty}
            onClick={handleSave}
          >
            <Save size={15} />
            <span>Guardar cambios</span>
          </button>
        </>
      }
      summaryLeft={
        <div className="ficha-hero-cover">
          {coverAttachment?.url && (
            <img
              src={coverAttachment.url}
              alt={form.name || item.name}
              className="ficha-hero-cover-img"
            />
          )}
          <div className="ficha-cover-top">
            <div style={{ position: 'relative' }}>
              <button
                type="button"
                className="ficha-cover-badge"
                style={{ cursor: 'pointer' }}
                onClick={(e) => {
                  e.stopPropagation();
                  setEdtPickerOpen((v) => !v);
                }}
                aria-expanded={edtPickerOpen}
                title="Cambiar de Componente, Producto o Paquete de trabajo"
              >
                <Layers3 size={13} />
                <span>{kindLabel}{item.code ? ` ${item.code}` : ''}</span>
                <ChevronDown size={12} style={{ color: '#64748b', transform: edtPickerOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s ease' }} />
              </button>
              {edtPickerOpen && (
                <EdtTreePopover
                  items={allEntries}
                  activeItemId={item.id}
                  onSelectItem={(selected) => {
                    if (String(selected.id) !== String(item.id)) {
                      navigateWithGuard(() => openChild(selected.id));
                    }
                  }}
                  onClose={() => setEdtPickerOpen(false)}
                />
              )}
            </div>
            <span className={`status-pill-solid ${statusClass(form.status)}`}>{form.status}</span>
          </div>
          {!coverAttachment?.url && (
            <div className="ficha-cover-body">
              <h2>{form.name || item.name}</h2>
              <p>{form.description || 'Elemento estructural del cronograma maestro. Consulta sus paquetes hijos, entregables, evidencias y dependencias en las pestañas inferiores.'}</p>
            </div>
          )}
          <div className="ficha-cover-footer">
            <button type="button" className="ficha-cover-pill" onClick={() => setTab('evidencias')}>
              <ImageIcon size={14} />
              <span>Ver todas las evidencias ({counts.evidencias})</span>
            </button>
          </div>
        </div>
      }
      progressTitle="Avance del elemento"
      progressPercent={form.progress}
      onProgressChange={handleProgressChange}
      progressHint={isRollupNode ? 'Desliza para ajustar (con subelementos)' : 'Desliza para ajustar'}
      metaItems={heroMetaItems}
      tabs={tabs}
      activeTab={tab}
      onTabChange={(id) => setTab(id as typeof tab)}
      sideContent={
        <>
          <section className="ficha-side-card">
            <div className="ficha-side-card-head">
              <h3>Entregables y documentos</h3>
              <button type="button" className="ficha-side-more-btn" onClick={() => setTab('entregables')}>
                Ver todos
              </button>
            </div>
            <div className="ficha-side-list">
              {(form.deliverable || item.deliverable) && (
                <div className="ficha-side-row">
                  <div className="ficha-side-row-main">
                    <span className="ficha-side-row-icon"><FileText size={15} /></span>
                    <div className="ficha-side-row-text">
                      <b>{form.deliverable || item.deliverable}</b>
                      <span>Entregable principal</span>
                    </div>
                  </div>
                  <span className={`status-pill-solid ${statusClass(form.status)}`}>{form.status}</span>
                </div>
              )}
              {(item.deliverables || []).slice(0, 4).map((d: DeliverableItem) => {
                const Icon = DELIVERABLE_ICONS[d.type] || FileText;
                return (
                  <div key={d.id} className="ficha-side-row">
                    <div className="ficha-side-row-main">
                      <span className="ficha-side-row-icon"><Icon size={15} /></span>
                      <div className="ficha-side-row-text">
                        <b>{d.name}</b>
                        <span>{estadosEntregableMap[d.estadoCodigo || 'pendiente'] || 'Pendiente'}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
              {!(form.deliverable || item.deliverable) && (item.deliverables || []).length === 0 && (
                <p className="ficha-side-empty">Sin entregables registrados.</p>
              )}
            </div>
          </section>

          <section className="ficha-side-card">
            <div className="ficha-side-card-head">
              <h3>Tareas vinculadas</h3>
              <button type="button" className="ficha-side-more-btn" onClick={() => setTab('tareas')}>
                Ver todas
              </button>
            </div>
            <div className="ficha-side-list">
              {linkedTasks.length === 0 ? (
                <p className="ficha-side-empty">Sin tareas vinculadas.</p>
              ) : (
                linkedTasks.slice(0, 5).map((t) => (
                  <div key={String(t.id)} className="ficha-side-row">
                    <div className="ficha-side-row-main">
                      <span className="ficha-side-row-icon"><ListChecks size={15} /></span>
                      <div className="ficha-side-row-text">
                        <b>{t.title || t.name}</b>
                        <span>{t.owner || 'Sin responsable'} · {t.due || 'Sin fecha'}</span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>
        </>
      }
      footer={
        <div className="ficha-footer-actions">
          {savedFlash && <em className="gantt-element-saved">Cambios guardados</em>}
          {isDirty && !savedFlash && <span className="ficha-dirty-badge">Cambios sin guardar</span>}
          <button type="button" className="btn danger-ghost" onClick={handleDelete}>
            <Trash2 size={15} />
            <span>Eliminar {kindLabel.toLowerCase()}</span>
          </button>
          <button type="button" className="btn secondary" onClick={goBack}>Cancelar</button>
          <button
            type="button"
            className={`btn primary ${!isDirty ? 'ficha-btn-save-idle' : ''}`.trim()}
            disabled={!isDirty}
            onClick={handleSave}
          >
            <Save size={15} />
            <span>Guardar cambios</span>
          </button>
        </div>
      }
    >
      {tab === 'config' && (
        <div className="gantt-element-config">
          <section className="gantt-element-card gantt-element-span-4">
            <h3><ListChecks size={17} /> Información general</h3>
            <label>Nombre del elemento
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </label>
            <label>Descripción
              <textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </label>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12, fontWeight: 600, color: '#475569' }}>
              <span>Estado</span>
              <AppSelect
                value={form.status}
                options={STATUS_OPTIONS.map((s) => ({ value: s, label: s }))}
                onChange={(val) => handleStatusChange(val as StatusOption)}
                title="Estado del elemento"
                ariaLabel="Estado del elemento"
              />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12, fontWeight: 600, color: '#475569' }}>
              <span>Fase del proyecto</span>
              <AppSelect
                value={form.faseId}
                options={[
                  { value: '', label: 'Sin fase asignada' },
                  ...PROJECT_PHASES_CATALOG.map((f) => ({ value: f.id, label: `${f.code} · ${f.name}` })),
                ]}
                onChange={(val) => setForm({ ...form, faseId: val })}
                title="Fase PMBOK"
                ariaLabel="Fase del proyecto"
              />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12, fontWeight: 600, color: '#475569' }}>
              <span>Componente / Nodo padre</span>
              <AppSelect
                value={form.parentId}
                options={[
                  { value: '', label: 'Nivel raíz (Componente principal)' },
                  ...allEntries
                    .filter((c) => c.id !== item.id)
                    .map((c) => ({ value: c.id, label: `${c.code ? `${c.code} · ` : ''}${c.name}` })),
                ]}
                onChange={(val) => setForm({ ...form, parentId: val })}
                title="Ubicación en la jerarquía EDT"
                ariaLabel="Componente o nodo padre"
              />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12, fontWeight: 600, color: '#475569' }}>
              <span>Responsable</span>
              <AppSelect
                value={form.gestor || 'Sin asignar'}
                options={[
                  { value: 'Sin asignar', label: 'Sin asignar' },
                  ...availableGestores.map((g) => ({ value: g, label: g })),
                ]}
                onChange={(val) => setForm({ ...form, gestor: val === 'Sin asignar' ? '' : val })}
                title="Integrantes del equipo"
                ariaLabel="Responsable"
              />
            </div>
            <label>Entidad responsable
              <input value={form.entidadResponsable} placeholder="Sede / unidad" onChange={(e) => setForm({ ...form, entidadResponsable: e.target.value })} />
            </label>
            <label className="ficha-checkbox-inline">
              <input
                type="checkbox"
                checked={form.isDeliverableNode}
                onChange={(e) => setForm({ ...form, isDeliverableNode: e.target.checked })}
                style={{ width: 15, height: 15, accentColor: '#0066ff', flexShrink: 0 }}
              />
              <span>Marcar como Entregable oficial (EDT)</span>
            </label>
          </section>

          <section className="gantt-element-card gantt-element-span-4">
            <h3><CalendarDays size={17} /> Programación</h3>
            <div className="gantt-element-dates">
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12, fontWeight: 600, color: '#475569' }}>
                <span>Fecha de inicio</span>
                <AppDatePicker
                  value={form.start}
                  onChange={(iso) => setForm((prev) => ({ ...prev, start: iso, end: iso && prev.end && iso > prev.end ? iso : prev.end }))}
                  ariaLabel="Fecha de inicio"
                />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12, fontWeight: 600, color: '#475569' }}>
                <span>Fecha de fin (prevista)</span>
                <AppDatePicker
                  value={form.end}
                  alignRight
                  onChange={(iso) => setForm((prev) => ({ ...prev, end: iso, start: iso && prev.start && iso < prev.start ? iso : prev.start }))}
                  ariaLabel="Fecha de fin prevista"
                />
              </div>
              <div className="gantt-element-duration"><Clock size={15} /><div><span>Duración</span><b>{duration} días</b></div></div>
            </div>

            <div style={{ marginTop: 14, padding: '12px 14px', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 10, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: '#334155', textTransform: 'uppercase', letterSpacing: '0.03em' }}>
                  Línea base contractual
                </span>
                <button
                  type="button"
                  className="btn secondary"
                  style={{ padding: '4px 10px', fontSize: 11.5, background: '#eff6ff', color: '#1d4ed8', borderColor: '#bfdbfe' }}
                  onClick={() => setForm((prev) => ({ ...prev, baselineStart: prev.start, baselineEnd: prev.end }))}
                >
                  {form.baselineStart ? 'Actualizar línea base' : 'Fijar línea base'}
                </button>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 11.5, fontWeight: 600, color: '#64748b' }}>
                  <span>Inicio aprobado</span>
                  <AppDatePicker
                    value={form.baselineStart}
                    onChange={(iso) => setForm((prev) => ({ ...prev, baselineStart: iso }))}
                    ariaLabel="Inicio aprobado de línea base"
                  />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 11.5, fontWeight: 600, color: '#64748b' }}>
                  <span>Fin aprobado</span>
                  <AppDatePicker
                    value={form.baselineEnd}
                    alignRight
                    onChange={(iso) => setForm((prev) => ({ ...prev, baselineEnd: iso }))}
                    ariaLabel="Fin aprobado de línea base"
                  />
                </div>
              </div>
              {(item.actualStart || item.actualEnd) && (
                <div className="gantt-element-dates meta" style={{ marginTop: 2 }}>
                  {item.actualStart && <span>Inicio real: {fmtDate(item.actualStart)}</span>}
                  {item.actualEnd && <span>Fin real: {fmtDate(item.actualEnd)}</span>}
                </div>
              )}
            </div>
          </section>

          <section className="gantt-element-card gantt-element-span-4">
            <h3><Layers3 size={17} /> Alcance y territorio</h3>
            <label>Región
              <input value={form.region} placeholder="Ej. Nacional / Sede Norte" onChange={(e) => setForm({ ...form, region: e.target.value })} />
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <label>Sede
                <input value={form.sede} placeholder="Sede / unidad" onChange={(e) => setForm({ ...form, sede: e.target.value })} />
              </label>
              <label>Distrito
                <input value={form.distrito} placeholder="Distrito" onChange={(e) => setForm({ ...form, distrito: e.target.value })} />
              </label>
            </div>
            <div className="gantt-element-row">
              <div>
                <b>{counts.paquetes}</b>
                <span>Paquetes de trabajo hijos</span>
              </div>
              <button type="button" className="btn secondary" onClick={() => setTab('paquetes')}>Ver paquetes</button>
            </div>
            <div className="gantt-element-row">
              <div>
                <b>{form.deliverable || item.deliverable || 'Sin entregable principal'}</b>
                <span>Entregable principal</span>
              </div>
              <button type="button" className="btn secondary" onClick={() => setTab('entregables')}>Ver entregables</button>
            </div>
            <div className="gantt-element-row">
              <div>
                <b>{counts.dependencias > 0 ? `${counts.dependencias} dependencia(s)` : 'Sin dependencias'}</b>
                <span>Requisitos previos de ejecución</span>
              </div>
              <button type="button" className="btn secondary" onClick={() => setTab('dependencias')}>Configurar</button>
            </div>
          </section>
        </div>
      )}

    {tab === 'paquetes' && (
      <div className="gantt-element-list" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 10, padding: '10px 12px' }}>
          <input
            value={newChildName}
            onChange={(e) => setNewChildName(e.target.value)}
            placeholder="Nombre del nuevo paquete de trabajo hijo..."
            style={{ flex: 1, height: 36, borderRadius: 8, border: '1px solid #cbd5e1', padding: '0 11px', fontSize: 13, background: '#ffffff', color: '#0f172a' }}
          />
          <button
            type="button"
            className="btn primary"
            onClick={() => {
              const title = newChildName.trim();
              if (!title) return;
              const nextCode = item.code ? `${item.code.replace(/\.$/, '')}.${childEntries.length + 1}` : `${childEntries.length + 1}`;
              const newItem: Item = {
                id: `item-${Date.now()}`,
                code: nextCode,
                name: title,
                parentId: item.id,
                kind: 'sub',
                wbsNodeType: 'PAQUETE_TRABAJO',
                edtType: 'PAQUETE_TRABAJO',
                status: 'Pendiente',
                progress: 0,
                start: form.start || item.start,
                end: form.end || item.end,
                faseId: form.faseId || item.faseId || null,
                gestor: form.gestor || item.gestor || 'Sin asignar',
                entidadResponsable: form.entidadResponsable || item.entidadResponsable || 'Sede / unidad',
              } as Item;
              persistItems((list) => [...list, newItem], newItem.id);
              setNewChildName('');
            }}
          >
            <Plus size={14} />
            <span>Agregar paquete</span>
          </button>
        </div>
        {childEntries.length === 0
          ? emptyBox('paquetes de trabajo')
          : childEntries.map((c) => (
            <article key={c.id} className="gantt-element-row-item" onClick={() => openChild(c.id)}>
              <div>
                <b>{c.code ? `${c.code.endsWith('.') ? c.code : `${c.code} `}` : ''}{c.name}</b>
                <span>{fmtDate(c.start)} – {fmtDate(c.end)} · {durationDays(c.start, c.end)} días</span>
              </div>
              <div className="gantt-element-row-item-side">
                <span className={`status-pill-solid ${statusClass(c.status)}`}>{c.status}</span>
                <i>{c.progress}%</i>
              </div>
            </article>
          ))}
      </div>
    )}

    {tab === 'entregables' && (
      <div className="gantt-element-list" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <section className="gantt-element-card" style={{ gap: 12 }}>
          <label>
            Entregable principal del elemento
            <input
              value={form.deliverable}
              placeholder="Ej. Resolución Directoral Regional aprobada"
              onChange={(e) => setForm({ ...form, deliverable: e.target.value })}
            />
          </label>
          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 180px auto', gap: 10, alignItems: 'center' }}>
            <input
              value={newDelivName}
              onChange={(e) => setNewDelivName(e.target.value)}
              placeholder="Agregar nuevo entregable específico..."
              style={{ height: 38, borderRadius: 8, border: '1px solid #e2e8f0', padding: '0 11px', fontSize: 13.5, background: '#ffffff', color: '#0f172a' }}
            />
            <AppSelect
              value={newDelivType}
              onChange={(v) => setNewDelivType(v as typeof newDelivType)}
              options={[
                { value: 'document', label: 'Documento' },
                { value: 'spreadsheet', label: 'Hoja de cálculo' },
                { value: 'presentation', label: 'Presentación' },
                { value: 'link', label: 'Enlace' },
                { value: 'physical', label: 'Entregable físico' },
              ]}
              ariaLabel="Tipo de entregable"
            />
            <button
              type="button"
              className="btn primary"
              onClick={() => {
                const name = newDelivName.trim();
                if (!name) return;
                const nextDeliv: DeliverableItem = {
                  id: `deliv-${Date.now()}`,
                  name,
                  type: newDelivType,
                  estadoCodigo: 'pendiente',
                };
                persistItems(
                  (list) =>
                    list.map((x) =>
                      String(x.id) === String(item.id)
                        ? { ...x, deliverables: [...(x.deliverables || []), nextDeliv] }
                        : x
                    ),
                  item.id,
                );
                setNewDelivName('');
              }}
            >
              <Plus size={14} />
              <span>Agregar</span>
            </button>
          </div>
        </section>

        {(item.deliverables || []).map((d: DeliverableItem) => {
          const Icon = DELIVERABLE_ICONS[d.type] || FileText;
          const estCod = d.estadoCodigo || 'pendiente';
          return (
            <article key={d.id} className="gantt-element-row-item">
              <div><b><Icon size={15} /> {d.name}</b><span>{d.type === 'link' ? 'Enlace de referencia' : 'Documento / evidencia del entregable'}</span></div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 180 }} onClick={(e) => e.stopPropagation()}>
                <AppSelect
                  value={estCod}
                  options={Object.entries(estadosEntregableMap).map(([cod, nombre]) => ({ value: cod, label: nombre }))}
                  onChange={(nextEst) => {
                    persistItems(
                      (list) =>
                        list.map((x) =>
                          String(x.id) === String(item.id)
                            ? {
                                ...x,
                                deliverables: (x.deliverables || []).map((it) =>
                                  it.id === d.id ? { ...it, estadoCodigo: nextEst } : it
                                ),
                              }
                            : x
                        ),
                      item.id,
                    );
                  }}
                  ariaLabel="Estado del entregable"
                />
                {d.url && <a href={d.url} target="_blank" rel="noreferrer" className="btn secondary">Abrir</a>}
                <button
                  type="button"
                  className="btn danger-ghost"
                  style={{ padding: '6px 9px' }}
                  aria-label="Eliminar entregable"
                  onClick={() => {
                    persistItems(
                      (list) =>
                        list.map((x) =>
                          String(x.id) === String(item.id)
                            ? { ...x, deliverables: (x.deliverables || []).filter((it) => it.id !== d.id) }
                            : x
                        ),
                      item.id,
                    );
                  }}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </article>
          );
        })}
        {!form.deliverable && counts.entregables === 0 && emptyBox('entregables')}
      </div>
    )}

    {tab === 'evidencias' && (
      <div className="gantt-element-list" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="ficha-dropzone">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#0369a1', fontSize: 13, fontWeight: 650 }}>
              <Paperclip size={15} />
              <span>Adjuntar evidencia o documento de sustento</span>
            </div>
            <label className="btn secondary" style={{ padding: '5px 12px', fontSize: 12, cursor: 'pointer', background: '#ffffff', borderColor: '#bae6fd', color: '#0284c7' }}>
              <span>Seleccionar archivo</span>
              <input
                type="file"
                style={{ display: 'none' }}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const nextAttach: AttachmentItem = {
                    id: `att-${Date.now()}`,
                    name: file.name,
                    date: new Date().toISOString().slice(0, 10),
                  };
                  persistItems(
                    (list) =>
                      list.map((x) =>
                        String(x.id) === String(item.id)
                          ? { ...x, attachments: [...(x.attachments || []), nextAttach] }
                          : x
                      ),
                    item.id
                  );
                  e.target.value = '';
                }}
              />
            </label>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr) auto', gap: 8 }}>
            <input
              value={newAttachName}
              onChange={(e) => setNewAttachName(e.target.value)}
              placeholder="Nombre de la evidencia o documento..."
              style={{ height: 36, borderRadius: 8, border: '1px solid #bae6fd', padding: '0 11px', fontSize: 13, background: '#ffffff', color: '#0f172a' }}
            />
            <input
              value={newAttachUrl}
              onChange={(e) => setNewAttachUrl(e.target.value)}
              placeholder="URL opcional (Drive, PDF, imagen)..."
              style={{ height: 36, borderRadius: 8, border: '1px solid #bae6fd', padding: '0 11px', fontSize: 13, background: '#ffffff', color: '#0f172a' }}
            />
            <button
              type="button"
              className="btn primary"
              onClick={() => {
                const name = newAttachName.trim();
                if (!name) return;
                const nextAttach: AttachmentItem = {
                  id: `att-${Date.now()}`,
                  name,
                  date: new Date().toISOString().slice(0, 10),
                  url: newAttachUrl.trim() || undefined,
                };
                persistItems(
                  (list) =>
                    list.map((x) =>
                      String(x.id) === String(item.id)
                        ? { ...x, attachments: [...(x.attachments || []), nextAttach] }
                        : x
                    ),
                  item.id
                );
                setNewAttachName('');
                setNewAttachUrl('');
              }}
            >
              <Plus size={14} />
              <span>Adjuntar</span>
            </button>
          </div>
        </div>
        {(item.attachments || []).map((a: AttachmentItem) => (
          <article key={a.id} className="gantt-element-row-item">
            <div><b><Paperclip size={15} /> {a.name}</b><span>{fmtDate(a.date)}</span></div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              {a.url ? <a href={a.url} target="_blank" rel="noreferrer" className="btn secondary">Descargar</a> : null}
              <button
                type="button"
                className="btn danger-ghost"
                style={{ padding: '6px 9px' }}
                aria-label="Eliminar evidencia"
                onClick={() => {
                  persistItems(
                    (list) =>
                      list.map((x) =>
                        String(x.id) === String(item.id)
                          ? { ...x, attachments: (x.attachments || []).filter((it) => it.id !== a.id) }
                          : x
                      ),
                    item.id,
                  );
                }}
              >
                <Trash2 size={14} />
              </button>
            </div>
          </article>
        ))}
        {counts.evidencias === 0 && emptyBox('evidencias')}
      </div>
    )}

    {tab === 'dependencias' && (() => {
      const currentPredId = item.dependencies?.[0] || '';
      const currentDepType = (item as any)?.dependencyType || 'FS';
      const successors = allEntries.filter((x) => x.id !== item.id && x.dependencies?.includes(item.id));
      const candidates = allEntries.filter((x) => x.id !== item.id && Boolean(x.code));
      return (
        <div className="gantt-element-list" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 12, padding: 16, display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 12 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <label style={{ fontSize: 12.5, fontWeight: 600, color: '#334155' }}>Predecesor requerido</label>
              <AppSelect
                value={currentPredId}
                options={[
                  { value: '', label: 'Sin predecesor (Actividad inicial)' },
                  ...candidates.map((c) => ({ value: c.id, label: `${c.code} · ${c.name}`, sublabel: `Fin: ${fmtDate(c.end)}` })),
                ]}
                onChange={(nextPred) => {
                  persistItems(
                    (list) =>
                      list.map((x) => (String(x.id) === String(item.id) ? { ...x, dependencies: nextPred ? [nextPred] : [] } : x)),
                    item.id,
                  );
                }}
                title="Predecesor en Cadena / Ruta Crítica"
                ariaLabel="Predecesor requerido"
              />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <label style={{ fontSize: 12.5, fontWeight: 600, color: '#334155' }}>Tipo de dependencia</label>
              <AppSelect
                value={currentDepType}
                options={Object.entries(tiposDepMap).map(([cod, alias]) => ({ value: cod, label: `${cod} · ${alias}` }))}
                onChange={(nextType) => {
                  persistItems(
                    (list) =>
                      list.map((x) => (String(x.id) === String(item.id) ? ({ ...x, dependencyType: nextType } as Item) : x)),
                    item.id,
                  );
                }}
                title="Tipo de relación lógica"
                ariaLabel="Tipo de dependencia"
              />
            </div>
          </div>

          {dependencies.length > 0 && (
            <div>
              <h4 style={{ margin: '0 0 8px', fontSize: 13, fontWeight: 700, color: '#0f172a' }}>Predecesores vinculados</h4>
              {dependencies.map((d) => {
                const dep = allEntries.find((x) => String(x.id) === String(d.id));
                const tipoAlias = tiposDepMap[currentDepType] || 'Fin a comienzo';
                return (
                  <article key={d.id} className="gantt-element-row-item" onClick={() => openChild(d.id)}>
                    <div><b><Link2 size={15} /> {d.code ? `${d.code} ` : ''}{d.name || d.id}</b><span>Predecesor requerido · Tipo: {currentDepType} ({tipoAlias})</span></div>
                    {dep && <span className={`status-pill-solid ${statusClass(dep.status)}`}>{dep.status}</span>}
                  </article>
                );
              })}
            </div>
          )}

          <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 12, padding: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 10 }}>
              <h4 style={{ margin: 0, fontSize: 13, fontWeight: 700, color: '#0f172a' }}>Actividades sucesoras ({successors.length})</h4>
              <div style={{ width: 280 }}>
                <AppSelect
                  value=""
                  placeholder="+ Vincular sucesora..."
                  options={candidates
                    .filter((c) => !successors.some((s) => s.id === c.id))
                    .map((c) => ({ value: c.id, label: `${c.code} · ${c.name}` }))}
                  onChange={(succId) => {
                    if (!succId) return;
                    persistItems(
                      (list) =>
                        list.map((x) => {
                          if (String(x.id) !== succId) return x;
                          const deps = new Set(x.dependencies || []);
                          deps.add(item.id);
                          return { ...x, dependencies: Array.from(deps) };
                        }),
                      succId,
                    );
                  }}
                  title="Vincular actividad sucesora"
                  ariaLabel="Vincular actividad sucesora"
                />
              </div>
            </div>
            {successors.length === 0 ? emptyBox('sucesoras') : successors.map((s) => (
              <article key={s.id} className="gantt-element-row-item" style={{ marginBottom: 6 }}>
                <div onClick={() => openChild(s.id)} style={{ cursor: 'pointer', flex: 1 }}>
                  <b><Link2 size={15} /> {s.code ? `${s.code} ` : ''}{s.name}</b>
                  <span>Inicia después de este elemento</span>
                </div>
                <button
                  type="button"
                  className="btn secondary"
                  style={{ padding: '4px 10px', fontSize: 12 }}
                  onClick={() => {
                    persistItems(
                      (list) =>
                        list.map((x) => (String(x.id) === String(s.id) ? { ...x, dependencies: (x.dependencies || []).filter((d) => d !== item.id) } : x)),
                      s.id,
                    );
                  }}
                >
                  Quitar
                </button>
              </article>
            ))}
          </div>
        </div>
      );
    })()}

    {tab === 'tareas' && (
      <div className="gantt-element-list" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 10, padding: '10px 12px' }}>
          <input
            value={newTaskTitle}
            onChange={(e) => setNewTaskTitle(e.target.value)}
            placeholder="Nueva tarea operativa vinculada a este elemento..."
            style={{ flex: 1, height: 36, borderRadius: 8, border: '1px solid #cbd5e1', padding: '0 11px', fontSize: 13, background: '#ffffff', color: '#0f172a' }}
          />
          <button
            type="button"
            className="btn primary"
            onClick={() => {
              const title = newTaskTitle.trim();
              if (!title || !projectId) return;
              const nextTask = {
                id: `t-${Date.now()}`,
                title,
                milestone: item.name,
                owner: form.gestor || item.gestor || 'Sin asignar',
                due: form.end || item.end || '',
                status: 'Pendiente',
                priority: 'Media',
              };
              const nextList = [nextTask, ...allTasks];
              setAllTasks(nextList);
              setNewTaskTitle('');
              if (modoSync === 'manual') {
                pendingTasksRef.current = nextList;
                setPendingManualCount(pendingSyncIdsRef.current.size + 1);
              } else {
                void guardarTareasGp(projectId, nextList).catch((err) => {
                  console.warn('[FichaElemento] no se pudo guardar tarea:', err);
                  setTasksVersion((v) => v + 1);
                });
              }
            }}
          >
            <Plus size={14} />
            <span>Crear tarea</span>
          </button>
        </div>

        {linkedTasks.length === 0
          ? emptyBox('tareas vinculadas')
          : linkedTasks.map((t) => {
            const isDone = t.status === 'Cumplida' || t.status === 'Cumple' || t.status === 'Completado' || t.status === 'Completada';
            return (
              <article key={String(t.id)} className="gantt-element-row-item">
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <input
                    type="checkbox"
                    checked={isDone}
                    onChange={() => {
                      if (!projectId) return;
                      const updated = allTasks.map((it: any) =>
                        String(it.id) === String(t.id) ? { ...it, status: isDone ? 'Pendiente' : 'Cumplida' } : it
                      );
                      setAllTasks(updated);
                      if (modoSync === 'manual') {
                        pendingTasksRef.current = updated;
                        setPendingManualCount(pendingSyncIdsRef.current.size + 1);
                      } else {
                        void guardarTareasGp(projectId, updated).catch((err) => {
                          console.warn('[FichaElemento] no se pudo actualizar tarea:', err);
                          setTasksVersion((v) => v + 1);
                        });
                      }
                    }}
                    style={{ width: 16, height: 16, accentColor: '#16a34a', cursor: 'pointer' }}
                  />
                  <div>
                    <b style={{ textDecoration: isDone ? 'line-through' : 'none', color: isDone ? '#94a3b8' : '#0f172a' }}>{t.title || t.name}</b>
                    <span>{t.owner || 'Sin responsable'} · Vence {t.due || '—'}</span>
                  </div>
                </div>
                <span className={`status-pill-solid ${isDone ? 'complete' : t.status === 'En proceso' ? 'progress' : t.status === 'Bloqueada' ? 'late' : 'pending'}`}>{t.status}</span>
              </article>
            );
          })}
      </div>
    )}
    </FichaShell>

    {unsavedAlertOpen && (
      <div
        className="overlay"
        style={{ zIndex: 99999 }}
        onClick={(e) => {
          if (e.target === e.currentTarget) setUnsavedAlertOpen(false);
        }}
      >
        <div className="unsaved-alert-modal" onClick={(e) => e.stopPropagation()}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14, marginBottom: 14 }}>
            <div className="unsaved-alert-icon">
              <Save size={20} color="#d97706" />
            </div>
            <div>
              <h3 style={{ margin: '0 0 4px', fontSize: 15.5, fontWeight: 700, color: '#0f172a' }}>
                Cambios sin guardar
              </h3>
              <p style={{ margin: 0, fontSize: 13, color: '#475569', lineHeight: 1.45 }}>
                Has realizado modificaciones en esta ficha. ¿Deseas descartarlas o guardar antes de salir?
              </p>
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button
              type="button"
              className="btn secondary"
              onClick={() => {
                setUnsavedAlertOpen(false);
                setPendingNavAction(null);
              }}
            >
              Continuar editando
            </button>
            <button
              type="button"
              className="btn danger-ghost"
              onClick={() => {
                setUnsavedAlertOpen(false);
                const act = pendingNavAction;
                setPendingNavAction(null);
                if (act) act();
                else performGoBack();
              }}
            >
              <Trash2 size={14} />
              <span>Descartar y salir</span>
            </button>
            <button
              type="button"
              className="btn primary"
              onClick={() => {
                handleSave();
                setUnsavedAlertOpen(false);
                const act = pendingNavAction;
                setPendingNavAction(null);
                if (act) act();
                else performGoBack();
              }}
            >
              <Save size={14} />
              <span>Guardar y salir</span>
            </button>
          </div>
        </div>
      </div>
    )}
    </>
  );
}
