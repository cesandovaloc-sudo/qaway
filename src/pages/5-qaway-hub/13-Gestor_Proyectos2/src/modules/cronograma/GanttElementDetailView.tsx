// @ts-nocheck
import { claveTareasLocal } from '../../services/gestorTareasLocalService';
import {
  ArrowLeft,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock,
  Edit3,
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
  Presentation,
  Save,
  Trash2,
  UserRound,
} from 'lucide-react';
import { useNavigate, useLocation } from 'react-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { AttachmentItem, DeliverableItem, Item, Status } from './CronogramaView';
import { OFFICIAL_WBS_DEPENDENCIES } from './CronogramaView';
import { PROJECT_PHASES_CATALOG } from './edtPmbokModel';
import { listarTiposDependenciaGestor, listarEstadosEntregableGestor } from '../../services/gpCatalogosService';
import { FichaShell, type FichaMetaItem } from '../../shared/project-shell';
import '../../shared/workspace.css';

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

export default function GanttElementDetailView() {
  const navigate = useNavigate();
  const location = useLocation();
  // La app no monta <Route> reales: el shell renderiza leyendo el pathname,
  // así que el ID se extrae directamente de la URL.
  const elementoId = useMemo(() => {
    const parts = location.pathname.split('/').filter(Boolean);
    return parts.length > 0 ? decodeURIComponent(parts[parts.length - 1]) : '';
  }, [location.pathname]);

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
  }, [elementoId, location.search]);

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
  const linkedTasks = useMemo(() => {
    if (!item) return [];
    try {
      const raw = JSON.parse(localStorage.getItem(claveTareasLocal()) || '[]');
      return Array.isArray(raw) ? linkTasks(item, raw) : [];
    } catch {
      return [];
    }
  }, [item]);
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
    gestor: item?.gestor || '',
    entidadResponsable: item?.entidadResponsable || '',
    start: item?.start || '',
    end: item?.end || '',
    deliverable: item?.deliverable || '',
  }));
  const [savedFlash, setSavedFlash] = useState(false);
  const configSectionRef = useRef<HTMLDivElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);

  const handleEditClick = () => {
    setTab('config');
    window.setTimeout(() => {
      configSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      nameInputRef.current?.focus({ preventScroll: true });
    }, 50);
  };
  useEffect(() => {
    setTab('config');
  }, [elementoId]);
  useEffect(() => {
    setForm({
      name: item?.name || '',
      description: item?.description || '',
      status: (item?.status || 'Pendiente') as StatusOption,
      gestor: item?.gestor || '',
      entidadResponsable: item?.entidadResponsable || '',
      start: item?.start || '',
      end: item?.end || '',
      deliverable: item?.deliverable || '',
    });
  }, [item?.id]);

  if (!item) {
    return <main className="gantt-element-page">
      <button className="btn secondary" onClick={() => navigate('/hub/gestor_proyectos/proyecto/gantt')}><ArrowLeft size={15} /> Volver al cronograma</button>
      <h1>Elemento no encontrado</h1>
    </main>;
  }

  const wbsType = item.wbsNodeType || (childEntries.length > 0 ? (item.parentId ? 'PRODUCTO' : 'COMPONENTE') : 'PAQUETE_TRABAJO');
  const kindLabel = KIND_LABELS[wbsType] || 'Componente';
  const duration = durationDays(item.start, item.end);

  const persistItems = (mutate: (list: Item[]) => Item[]) => {
    try {
      const pid = projectId;
      const maestroKey = `qaway-gantt-items-${pid}-maestro`;
      const baseKey = `qaway-gantt-items-${pid}`;
      const targetKey = localStorage.getItem(maestroKey) ? maestroKey : baseKey;
      const raw = localStorage.getItem(targetKey);
      const current = raw && Array.isArray(JSON.parse(raw)) && JSON.parse(raw).length > 0 ? (JSON.parse(raw) as Item[]) : [];
      const next = mutate(current.map((x) => ({ ...x })));
      localStorage.setItem(targetKey, JSON.stringify(next));
      window.dispatchEvent(new CustomEvent('qaway-gantt-items-updated'));
      return true;
    } catch {
      return false;
    }
  };

  const handleSave = () => {
    const ok = persistItems((list) => list.map((x) => (String(x.id) === String(item.id) ? {
      ...x,
      name: form.name.trim() || x.name,
      description: form.description,
      status: form.status,
      gestor: form.gestor.trim() || undefined,
      gestores: form.gestor.trim() ? [form.gestor.trim()] : x.gestores,
      entidadResponsable: form.entidadResponsable.trim() || undefined,
      start: form.start || x.start,
      end: form.end || x.end,
      deliverable: form.deliverable.trim() || undefined,
    } : x)));
    if (ok) {
      setSavedFlash(true);
      window.setTimeout(() => setSavedFlash(false), 2600);
    }
  };

  const handleDelete = () => {
    if (!window.confirm(`¿Eliminar «${item.name}» del cronograma? Esta acción no se puede deshacer.`)) return;
    const ok = persistItems((list) => list
      .filter((x) => String(x.id) !== String(item.id))
      .map((x) => (String(x.parentId) === String(item.id) ? ({ ...x, parentId: undefined }) : x)));
    if (ok) navigate('/hub/gestor_proyectos/proyecto/gantt');
  };

  const openChild = (childId: string) => navigate(`/hub/gestor_proyectos/proyecto/gantt/elemento/${encodeURIComponent(childId)}`);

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

  const goBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate('/hub/gestor_proyectos/proyecto');
    }
  };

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
      value: form.entidadResponsable || 'DRE / UGEL',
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
      value: <span className={`ficha-status-pill ${statusClass(form.status)}`}>{form.status}</span>,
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
    <FichaShell
      onBack={goBack}
      backLabel="Volver"
      icon={<FolderOpen size={24} />}
      eyebrow={kindLabel}
      code={item.code || undefined}
      title={form.name || item.name}
      headerActions={
        <>
          {savedFlash && <em className="gantt-element-saved">Cambios guardados</em>}
          <button type="button" className="btn secondary" onClick={handleEditClick}>
            <Edit3 size={15} />
            <span>Editar elemento</span>
          </button>
          <button type="button" className="btn primary" onClick={handleSave}>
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
            <span className="ficha-cover-badge">
              <Layers3 size={13} />
              <span>{kindLabel}{item.code ? ` ${item.code}` : ''}</span>
            </span>
            <span className={`ficha-status-pill ${statusClass(form.status)}`}>{form.status}</span>
          </div>
          {!coverAttachment?.url && (
            <div className="ficha-cover-body">
              <h2>{form.deliverable || item.deliverable || form.name || item.name}</h2>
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
      progressPercent={item.progress}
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
                  <span className={`ficha-status-pill ${statusClass(form.status)}`}>{form.status}</span>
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
        <>
          <button type="button" className="btn danger-ghost" onClick={handleDelete}>
            <Trash2 size={15} />
            <span>Eliminar elemento</span>
          </button>
          <div className="ficha-footer-actions">
            {savedFlash && <em className="gantt-element-saved">Cambios guardados</em>}
            <button type="button" className="btn secondary" onClick={goBack}>Cancelar</button>
            <button type="button" className="btn primary" onClick={handleSave}>
              <Save size={15} />
              <span>Guardar cambios</span>
            </button>
          </div>
        </>
      }
    >
      {tab === 'config' && (
        <div ref={configSectionRef} className="gantt-element-config">
          <section className="gantt-element-card gantt-element-span-4">
            <h3><ListChecks size={17} /> Información general</h3>
            <label>Nombre del elemento
              <input ref={nameInputRef} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </label>
            <label>Descripción
              <textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </label>
            <label>Estado
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as StatusOption })}>
                {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </label>
            <label>Responsable
              <input value={form.gestor} placeholder="Sin asignar" onChange={(e) => setForm({ ...form, gestor: e.target.value })} />
            </label>
            <label>Entidad responsable
              <input value={form.entidadResponsable} placeholder="DRE / UGEL" onChange={(e) => setForm({ ...form, entidadResponsable: e.target.value })} />
            </label>
          </section>

          <section className="gantt-element-card gantt-element-span-4">
            <h3><CalendarDays size={17} /> Programación</h3>
            <div className="gantt-element-dates">
              <label>Fecha de inicio
                <input type="date" value={form.start.slice(0, 10)} onChange={(e) => setForm({ ...form, start: e.target.value })} />
              </label>
              <label>Fecha de fin (prevista)
                <input type="date" value={form.end.slice(0, 10)} onChange={(e) => setForm({ ...form, end: e.target.value })} />
              </label>
              <div className="gantt-element-duration"><Clock size={15} /><div><span>Duración</span><b>{duration} días</b></div></div>
            </div>
            {(item.baselineStart || item.actualStart || item.actualEnd) && (
              <div className="gantt-element-dates meta">
                {item.baselineStart && <span>Línea base: {fmtDate(item.baselineStart)} – {fmtDate(item.baselineEnd || item.end)}</span>}
                {item.actualStart && <span>Inicio real: {fmtDate(item.actualStart)}</span>}
                {item.actualEnd && <span>Fin real: {fmtDate(item.actualEnd)}</span>}
              </div>
            )}
          </section>

          <section className="gantt-element-card gantt-element-span-4">
            <h3><Layers3 size={17} /> Alcance y estructura</h3>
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
      <div className="gantt-element-list">
        {childEntries.length === 0
          ? emptyBox('paquetes de trabajo')
          : childEntries.map((c) => (
            <article key={c.id} className="gantt-element-row-item" onClick={() => openChild(c.id)}>
              <div>
                <b>{c.code ? `${c.code.endsWith('.') ? c.code : `${c.code} `}` : ''}{c.name}</b>
                <span>{fmtDate(c.start)} – {fmtDate(c.end)} · {durationDays(c.start, c.end)} días</span>
              </div>
              <div className="gantt-element-row-item-side">
                <span className={`status ${statusClass(c.status)}`}>{c.status}</span>
                <i>{c.progress}%</i>
              </div>
            </article>
          ))}
      </div>
    )}

    {tab === 'entregables' && (
      <div className="gantt-element-list">
        {form.deliverable && (
          <article className="gantt-element-row-item main">
            <div><b>{form.deliverable}</b><span>Entregable principal del elemento</span></div>
            <span className={`status ${statusClass(form.status)}`}>{form.status}</span>
          </article>
        )}
        {(item.deliverables || []).map((d: DeliverableItem) => {
          const Icon = DELIVERABLE_ICONS[d.type] || FileText;
          const estCod = d.estadoCodigo || 'pendiente';
          const estNombre = estadosEntregableMap[estCod] || 'Pendiente';
          const estClass = estCod === 'aprobado' || estCod === 'completado' ? 'complete' : estCod === 'en_proceso' ? 'progress' : estCod === 'rechazado' ? 'late' : 'pending';
          return (
            <article key={d.id} className="gantt-element-row-item">
              <div><b><Icon size={15} /> {d.name}</b><span>{d.type === 'link' ? 'Enlace de referencia' : 'Documento / evidencia del entregable'}</span></div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span className={`status ${estClass}`}>{estNombre}</span>
                {d.url && <a href={d.url} target="_blank" rel="noreferrer" className="btn secondary" onClick={(e) => e.stopPropagation()}>Abrir</a>}
              </div>
            </article>
          );
        })}
        {!form.deliverable && counts.entregables === 0 && emptyBox('entregables')}
      </div>
    )}

    {tab === 'evidencias' && (
      <div className="gantt-element-list">
        {(item.attachments || []).map((a: AttachmentItem) => (
          <article key={a.id} className="gantt-element-row-item">
            <div><b><Paperclip size={15} /> {a.name}</b><span>{fmtDate(a.date)}</span></div>
            {a.url ? <a href={a.url} target="_blank" rel="noreferrer" className="btn secondary">Descargar</a> : null}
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
              <select
                value={currentPredId}
                onChange={(e) => {
                  const nextPred = e.target.value;
                  persistItems((list) =>
                    list.map((x) => (String(x.id) === String(item.id) ? { ...x, dependencies: nextPred ? [nextPred] : [] } : x)),
                  );
                }}
                style={{ height: 38, borderRadius: 8, border: '1px solid #cbd5e1', padding: '0 10px', fontSize: 13, color: '#0f172a', background: '#ffffff' }}
              >
                <option value="">Sin predecesor (Actividad inicial)</option>
                {candidates.map((c) => (
                  <option key={c.id} value={c.id}>{c.code} · {c.name}</option>
                ))}
              </select>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <label style={{ fontSize: 12.5, fontWeight: 600, color: '#334155' }}>Tipo de dependencia</label>
              <select
                value={currentDepType}
                onChange={(e) => {
                  const nextType = e.target.value;
                  persistItems((list) =>
                    list.map((x) => (String(x.id) === String(item.id) ? ({ ...x, dependencyType: nextType } as Item) : x)),
                  );
                }}
                style={{ height: 38, borderRadius: 8, border: '1px solid #cbd5e1', padding: '0 10px', fontSize: 13, color: '#0f172a', background: '#ffffff' }}
              >
                {Object.entries(tiposDepMap).map(([cod, alias]) => (
                  <option key={cod} value={cod}>{cod} · {alias}</option>
                ))}
              </select>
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
                    {dep && <span className={`status ${statusClass(dep.status)}`}>{dep.status}</span>}
                  </article>
                );
              })}
            </div>
          )}

          <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 12, padding: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <h4 style={{ margin: 0, fontSize: 13, fontWeight: 700, color: '#0f172a' }}>Actividades sucesoras ({successors.length})</h4>
              <select
                value=""
                onChange={(e) => {
                  const succId = e.target.value;
                  if (!succId) return;
                  persistItems((list) =>
                    list.map((x) => {
                      if (String(x.id) !== succId) return x;
                      const deps = new Set(x.dependencies || []);
                      deps.add(item.id);
                      return { ...x, dependencies: Array.from(deps) };
                    }),
                  );
                }}
                style={{ height: 34, borderRadius: 8, border: '1px solid #cbd5e1', padding: '0 10px', fontSize: 12.5, color: '#0f172a', background: '#ffffff', maxWidth: 280 }}
              >
                <option value="">+ Vincular sucesora...</option>
                {candidates.filter((c) => !successors.some((s) => s.id === c.id)).map((c) => (
                  <option key={c.id} value={c.id}>{c.code} · {c.name}</option>
                ))}
              </select>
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
                    persistItems((list) =>
                      list.map((x) => (String(x.id) === String(s.id) ? { ...x, dependencies: (x.dependencies || []).filter((d) => d !== item.id) } : x)),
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
      <div className="gantt-element-list">
        {linkedTasks.length === 0
          ? emptyBox('tareas vinculadas')
          : linkedTasks.map((t) => (
            <article key={String(t.id)} className="gantt-element-row-item">
              <div><b>{t.title || t.name}</b><span>{t.owner || 'Sin responsable'} · Vence {t.due || '—'}</span></div>
              <span className={`status ${t.status === 'Cumplida' || t.status === 'Cumple' ? 'complete' : t.status === 'En proceso' ? 'progress' : t.status === 'Bloqueada' ? 'late' : 'pending'}`}>{t.status}</span>
            </article>
          ))}
      </div>
    )}
    </FichaShell>
  );
}
