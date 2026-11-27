import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type React from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  CalendarDays,
  CalendarRange,
  ChartNoAxesColumnIncreasing,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Clock3,
  Download,
  Eye,
  EyeOff,
  Filter,
  Flag,
  Layers,
  Layers3,
  MapPin,
  Maximize2,
  Minimize2,
  Minus,
  PanelRightOpen,
  Plus,
  Redo2,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Tag,
  Undo2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { ProjectShellFilters, ProjectShellHeader, ProjectShellWorkspace } from '../../shared/project-shell';
import '../../shared/workspace.css';
import {
  getRegionCoordinador,
  MACROREGIONES_NACIONAL,
  normalizeRegionKey,
} from '../../shared/cronograma-core/regionalCoordinationModel';
import { DRE_JUNIN_DOTACION_2027_EDT } from '../../shared/cronograma-core/edtPmbokModel';
import { ALL_SEDES_EDT_ITEMS } from '../../shared/cronograma-core/sedesCatalogSeeds';

interface ModuloModeloViewProps {
  activeProject?: {
    id?: string;
    name?: string;
    moduleDescriptions?: Record<string, string>;
  };
  isActive?: boolean;
  onActions?: (actions: { notify: (msg: string) => void }) => void;
}

/**
 * Plantilla base oficial (cascarón visual vacío) para nuevos módulos del Gestor de Proyectos.
 * Conserva exactamente el header, tarjetas métricas opcionales (ojo), barra de filtros/herramientas,
 * fila secundaria, panel de filtros avanzados, botón Calendario y footer de Proyecto,
 * dejando el cuerpo central vacío y sin conexiones a Supabase ni servicios.
 */
export default function ModuloModeloView({ activeProject, onActions }: ModuloModeloViewProps) {
  const workspaceRef = useRef<HTMLElement>(null);
  const [showSummaryCards, setShowSummaryCards] = useState(false);
  const [showSecondaryFilters, setShowSecondaryFilters] = useState(false);
  const [advancedFiltersOpen, setAdvancedFiltersOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [activeMenu, setActiveMenu] = useState<'estado' | 'comp' | 'region' | null>(null);
  const [selectedStates, setSelectedStates] = useState<string[]>([]);
  const [vencimientosFilter, setVencimientosFilter] = useState<string>('todos');
  const [selectedEdtCodes, setSelectedEdtCodes] = useState<string[]>([]);
  const [expandedCompIds, setExpandedCompIds] = useState<Record<string, boolean>>({});
  const [selectedRegions, setSelectedRegions] = useState<string[]>([]);
  const [regionSearch, setRegionSearch] = useState('');
  const [expandedMacroIds, setExpandedMacroIds] = useState<Record<string, boolean>>({});

  const edtComponentsWithProducts = useMemo(
    () =>
      DRE_JUNIN_DOTACION_2027_EDT.filter((it) => !it.parentId).map((comp) => ({
        comp,
        products: DRE_JUNIN_DOTACION_2027_EDT.filter((it) => it.parentId === comp.id),
      })),
    []
  );

  const toggleState = (id: string) => {
    setSelectedStates((prev) => {
      if (prev.length === 0 || prev.includes('__NONE__')) return [id];
      return prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
    });
  };

  const toggleEdtCode = (code: string) => {
    setSelectedEdtCodes((prev) => {
      if (prev.length === 0 || prev.includes('__NONE__')) return [code];
      return prev.includes(code) ? prev.filter((x) => x !== code) : [...prev, code];
    });
  };

  const toggleRegion = (reg: string) => {
    setSelectedRegions((prev) => {
      if (prev.includes('__NONE__')) return [reg];
      return prev.includes(reg) ? prev.filter((r) => r !== reg) : [...prev, reg];
    });
  };

  const toggleMacroRegions = (regs: string[]) => {
    setSelectedRegions((prev) => {
      const cleanPrev = prev.filter((r) => r !== '__NONE__');
      const allIn = regs.every((r) => cleanPrev.includes(r));
      if (allIn) return cleanPrev.filter((r) => !regs.includes(r));
      return Array.from(new Set([...cleanPrev, ...regs]));
    });
  };

  const formatMacroName = useCallback((name: string): string => {
    if (!name) return '';
    return name
      .toLowerCase()
      .split(' ')
      .map((w) => (w.length > 0 ? w.charAt(0).toUpperCase() + w.slice(1) : ''))
      .join(' ');
  }, []);

  const sedesPorRegion = useMemo(() => {
    const counts = new Map<string, number>();
    const seenByRegion = new Map<string, Set<string>>();
    ALL_SEDES_EDT_ITEMS.forEach((u) => {
      const region = normalizeRegionKey(u.region);
      const sedeName = u.sede || u.name;
      if (!region || !sedeName) return;
      if (!seenByRegion.has(region)) seenByRegion.set(region, new Set());
      seenByRegion.get(region)!.add(sedeName);
    });
    seenByRegion.forEach((set, reg) => counts.set(reg, set.size));
    return counts;
  }, []);

  const totalSedesCount = useMemo(
    () => Array.from(sedesPorRegion.values()).reduce((a, b) => a + b, 0),
    [sedesPorRegion]
  );

  useEffect(() => {
    if (!activeMenu) return;
    const close = () => setActiveMenu(null);
    window.addEventListener('click', close);
    return () => window.removeEventListener('click', close);
  }, [activeMenu]);

  useEffect(() => {
    onActions?.({
      notify: () => {
        /* Hook disponible para notificaciones del shell */
      },
    });
  }, [onActions]);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = () => {
    const el = workspaceRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      el.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  return (
    <div className="gantt-v2 perspective-maestro">
      <div className="app">
        {/* Header Principal */}
        <ProjectShellHeader
          perspective="maestro"
          title={`Módulo Modelo · ${activeProject?.name || 'Gestión del Proyecto'}`}
          description={
            activeProject?.moduleDescriptions?.['moduloModelo'] ||
            'Plantilla base vacía lista para construir nuevos módulos manteniendo el diseño oficial.'
          }
          actions={
            <>
              <button
                type="button"
                className="btn secondary"
                onClick={() => setShowSummaryCards((v) => !v)}
                data-tooltip={showSummaryCards ? 'Ocultar tarjetas superiores' : 'Mostrar tarjetas superiores'}
                aria-label={showSummaryCards ? 'Ocultar tarjetas superiores' : 'Mostrar tarjetas superiores'}
              >
                {showSummaryCards ? <Eye size={15} /> : <EyeOff size={15} />}
              </button>
              <div className="menu-wrap">
                <button type="button" className="btn secondary">
                  <Download size={15} />
                  <span>Exportar</span>
                  <ChevronDown size={14} />
                </button>
              </div>
              <button type="button" className="btn secondary">
                <Upload size={15} />
                <span>Importar Cronograma</span>
              </button>
              <div className="menu-wrap">
                <button type="button" className="btn primary">
                  <Plus size={16} />
                  <span>Agregar Componente</span>
                  <ChevronDown size={14} />
                </button>
              </div>
            </>
          }
        />

        {/* Tarjetas Métricas Directivas (toggle desde el botón Ojo) */}
        {showSummaryCards && (
          <section className="metrics">
            <article className="metric blue">
              <span className="metric-icon">
                <CalendarDays size={22} />
              </span>
              <div className="metric-copy">
                <b>0</b>
                <strong>Componentes Principales</strong>
                <small>del proyecto (EDT Nivel 1)</small>
              </div>
              <ChartNoAxesColumnIncreasing className="bars" />
            </article>

            <article className="metric green">
              <span className="metric-icon">
                <CheckCircle2 size={22} />
              </span>
              <div className="metric-copy">
                <b>0</b>
                <strong>Completados</strong>
                <small>metas y entregables cumplidos</small>
              </div>
              <ChartNoAxesColumnIncreasing className="bars" />
            </article>

            <article className="metric amber">
              <span className="metric-icon">
                <Clock3 size={22} />
              </span>
              <div className="metric-copy">
                <b>0</b>
                <strong>En proceso</strong>
                <small>en ejecución activa</small>
              </div>
              <ChartNoAxesColumnIncreasing className="bars" />
            </article>

            <article className="metric red">
              <span className="metric-icon">
                <AlertTriangle size={22} />
              </span>
              <div className="metric-copy">
                <b>0</b>
                <strong>Con retraso</strong>
                <small>atención requerida</small>
              </div>
              <ChartNoAxesColumnIncreasing className="bars" />
            </article>

            <article className="metric overall">
              <div className="ring" style={{ '--p': '0%' } as React.CSSProperties}>
                <b>0%</b>
              </div>
              <div>
                <strong>Avance Global</strong>
                <small>según cronograma</small>
              </div>
              <ChartNoAxesColumnIncreasing className="bars" />
            </article>
          </section>
        )}

        {/* Workspace Central */}
        <ProjectShellWorkspace
          ref={workspaceRef}
          id="modulo-modelo-workspace"
          isFullscreen={isFullscreen}
        >
          <nav className="tabs">
            <div className="tabs-list">
              <button type="button" className="active">
                Todos <span>(0)</span>
              </button>

              {/* Filtro 1: Estado de avance + Plazos de vencimiento (estructura idéntica a Cronograma) */}
              <div className="filter-dropdown-wrap estado-filter-wrap tabs-filter-wrap" onClick={(e) => e.stopPropagation()}>
                <button
                  type="button"
                  className={`filter-card-btn estado-card-btn ${activeMenu === 'estado' ? 'active' : ''} ${
                    selectedStates.length > 0 || vencimientosFilter !== 'todos' ? 'filtered' : ''
                  }`}
                  onClick={() => setActiveMenu((m) => (m === 'estado' ? null : 'estado'))}
                  title="Filtrar por estado de avance y plazos de vencimiento"
                >
                  <div className="filter-card-copy">
                    <small>Estado</small>
                    <span>
                      {selectedStates.includes('__NONE__')
                        ? 'Ninguno'
                        : selectedStates.length === 0
                          ? 'Todos los estados'
                          : selectedStates.length === 1
                            ? selectedStates[0]
                            : `${selectedStates.length} seleccionados`}
                    </span>
                  </div>
                  <ChevronDown size={14} className="filter-chevron" />
                </button>
                {activeMenu === 'estado' && (
                  <div className="filter-card-popover" style={{ minWidth: 300 }} onClick={(e) => e.stopPropagation()}>
                    <div className="filter-popover-title filter-popover-title-row">
                      <span>Estado de avance</span>
                      {(selectedStates.length > 0 || vencimientosFilter !== 'todos') && (
                        <button
                          type="button"
                          className="filter-reset-link"
                          onClick={() => {
                            setSelectedStates([]);
                            setVencimientosFilter('todos');
                          }}
                        >
                          Restablecer
                        </button>
                      )}
                    </div>
                    <div className="filter-popover-list">
                      <button
                        type="button"
                        className={`filter-item-btn filter-item-check ${selectedStates.length === 0 ? 'selected' : ''}`}
                        onClick={() => setSelectedStates((prev) => (prev.length === 0 ? ['__NONE__'] : []))}
                      >
                        <span className="filter-item-main">
                          <span className={`filter-checkbox ${selectedStates.length === 0 ? 'checked' : ''}`}>
                            {selectedStates.length === 0 && <Check size={10} strokeWidth={3} />}
                          </span>
                          <span className="filter-item-text">
                            <strong>Ver todo</strong>
                          </span>
                        </span>
                        <span className="wbs-level-badge">{DRE_JUNIN_DOTACION_2027_EDT.length}</span>
                      </button>

                      {[
                        { id: 'Completados', label: 'Completados', dotColor: '#16a34a', badgeClass: 'badge-cumple' },
                        { id: 'En proceso', label: 'En proceso', dotColor: '#0284c7', badgeClass: 'badge-enproceso' },
                        { id: 'Con retraso', label: 'Con retraso', dotColor: '#dc2626', badgeClass: 'badge-retraso' },
                        { id: 'Pendiente', label: 'Pendientes', dotColor: '#94a3b8', badgeClass: 'badge-pendiente' },
                      ].map((opt) => {
                        const isChecked = selectedStates.length === 0 || selectedStates.includes(opt.id);
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            className={`filter-item-btn filter-item-check ${isChecked ? 'selected' : ''}`}
                            onClick={() => toggleState(opt.id)}
                          >
                            <span className="filter-item-main">
                              <span className={`filter-checkbox ${isChecked ? 'checked' : ''}`}>
                                {isChecked && <Check size={10} strokeWidth={3} />}
                              </span>
                              <span className="filter-status-dot" style={{ background: opt.dotColor }} />
                              <span className="filter-item-text">
                                <strong>{opt.label}</strong>
                              </span>
                            </span>
                            <span className={`wbs-level-badge ${opt.badgeClass}`}>0</span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="filter-popover-title filter-popover-subtitle">
                      <span>Plazos de vencimiento</span>
                    </div>
                    <div className="filter-popover-list">
                      {[
                        { id: 'todos', label: 'Todos los plazos', icon: CalendarDays },
                        { id: 'hoy', label: 'Vencen hoy', icon: Clock },
                        { id: 'semana', label: 'Vencen esta semana', icon: Clock3 },
                        { id: 'mes', label: 'Vencen este mes', icon: CalendarRange },
                        { id: 'trimestre', label: 'Vencen este trimestre', icon: CalendarRange },
                        { id: 'retraso', label: 'Con retraso crítico', icon: AlertTriangle },
                      ].map((opt) => {
                        const isSelected = vencimientosFilter === opt.id;
                        const IconComponent = opt.icon;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            className={`filter-item-btn filter-item-check ${isSelected ? 'selected' : ''}`}
                            onClick={() => setVencimientosFilter(opt.id)}
                          >
                            <span className="filter-item-main">
                              <span className={`filter-radio ${isSelected ? 'checked' : ''}`}>
                                {isSelected && <span className="filter-radio-dot" />}
                              </span>
                              <IconComponent size={13} style={{ color: '#64748b', flexShrink: 0 }} />
                              <span className="filter-item-text">
                                <strong>{opt.label}</strong>
                              </span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Filtro 2: Componente / Producto (estructura jerárquica idéntica a Cronograma) */}
              <div className="filter-dropdown-wrap comp-filter-wrap tabs-filter-wrap" onClick={(e) => e.stopPropagation()}>
                <button
                  type="button"
                  className={`filter-card-btn ${activeMenu === 'comp' ? 'active' : ''} ${
                    selectedEdtCodes.length > 0 ? 'filtered' : ''
                  }`}
                  onClick={() => setActiveMenu((m) => (m === 'comp' ? null : 'comp'))}
                >
                  <div className="filter-card-copy">
                    <small>Componente / Producto</small>
                    <span>
                      {selectedEdtCodes.includes('__NONE__')
                        ? 'Ninguno'
                        : selectedEdtCodes.length === 0
                          ? 'Todos los componentes'
                          : `${selectedEdtCodes.length} seleccionado(s)`}
                    </span>
                  </div>
                  <ChevronDown size={14} className="filter-chevron" />
                </button>
                {activeMenu === 'comp' && (
                  <div className="filter-card-popover" style={{ minWidth: 330 }} onClick={(e) => e.stopPropagation()}>
                    <div className="filter-popover-title filter-popover-title-row">
                      <span>Componentes y Productos</span>
                      {selectedEdtCodes.length > 0 && (
                        <button type="button" className="filter-reset-link" onClick={() => setSelectedEdtCodes([])}>
                          Restablecer ({selectedEdtCodes.length})
                        </button>
                      )}
                    </div>
                    <div className="filter-popover-list" style={{ maxHeight: 380, overflowX: 'hidden' }}>
                      {(() => {
                        const isAll = selectedEdtCodes.length === 0;
                        return (
                          <button
                            type="button"
                            className={`filter-item-btn filter-item-check ${isAll ? 'selected' : ''}`}
                            onClick={() => setSelectedEdtCodes((prev) => (prev.length === 0 ? ['__NONE__'] : []))}
                          >
                            <span className="filter-item-main">
                              <span className={`filter-checkbox ${isAll ? 'checked' : ''}`}>
                                {isAll && <Check size={10} strokeWidth={3} />}
                              </span>
                              <span className="filter-item-text">
                                <strong>Ver todo</strong>
                              </span>
                            </span>
                            <span className="wbs-level-badge">{DRE_JUNIN_DOTACION_2027_EDT.length}</span>
                          </button>
                        );
                      })()}

                      <div className="filter-popover-group-label" style={{ marginTop: 6 }}>
                        <span>Componentes Rectores EDT</span>
                      </div>

                      {edtComponentsWithProducts.map(({ comp, products }) => {
                        const isAll = selectedEdtCodes.length === 0;
                        const compIds = [comp.id, ...products.map((p) => p.id)];
                        const checkedCount = isAll ? compIds.length : compIds.filter((id) => selectedEdtCodes.includes(id)).length;
                        const isChecked = checkedCount === compIds.length;
                        const isIndeterminate = checkedCount > 0 && checkedCount < compIds.length;
                        const isExpanded = Boolean(expandedCompIds[comp.id]);

                        return (
                          <div key={comp.id}>
                            <div
                              className={`filter-item-btn filter-item-check ${isChecked || isIndeterminate ? 'selected' : ''}`}
                              style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '7px 8px' }}
                            >
                              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flex: 1, minWidth: 0 }}>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setExpandedCompIds((prev) => ({ ...prev, [comp.id]: !prev[comp.id] }));
                                  }}
                                  style={{ background: 'none', border: 'none', padding: 2, cursor: 'pointer', color: '#64748b', display: 'inline-flex', flexShrink: 0 }}
                                >
                                  {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                                </button>
                                <div
                                  style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1, minWidth: 0, cursor: 'pointer' }}
                                  onClick={() => toggleEdtCode(comp.id)}
                                >
                                  <span
                                    className={`filter-checkbox ${isChecked ? 'checked' : isIndeterminate ? 'indeterminate' : ''}`}
                                    style={{ flexShrink: 0, ...(isIndeterminate ? { background: '#0066ff', borderColor: '#0066ff' } : {}) }}
                                  >
                                    {isChecked && <Check size={10} strokeWidth={3} />}
                                    {isIndeterminate && <Minus size={10} strokeWidth={3} color="#ffffff" />}
                                  </span>
                                  <span className="filter-item-text" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', flex: 1 }}>
                                    <strong style={{ fontWeight: 600, fontSize: 13, color: '#0f172a' }}>
                                      {comp.code}. {comp.name}
                                    </strong>
                                  </span>
                                </div>
                              </div>
                              <span className="wbs-level-badge" style={{ marginLeft: 6, flexShrink: 0 }}>
                                {products.length + 1}
                              </span>
                            </div>

                            {isExpanded &&
                              products.map((prod) => {
                                const isProdChecked = isAll || selectedEdtCodes.includes(prod.id);
                                return (
                                  <button
                                    key={prod.id}
                                    type="button"
                                    className={`filter-item-btn filter-item-check ${isProdChecked ? 'selected' : ''}`}
                                    style={{ paddingLeft: 28 }}
                                    onClick={() => toggleEdtCode(prod.id)}
                                  >
                                    <span className="filter-item-main">
                                      <span className={`filter-checkbox ${isProdChecked ? 'checked' : ''}`}>
                                        {isProdChecked && <Check size={10} strokeWidth={3} />}
                                      </span>
                                      <span className="filter-item-text" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                        {prod.code}. {prod.name}
                                      </span>
                                    </span>
                                  </button>
                                );
                              })}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Filtro 3: Región (estructura jerárquica idéntica a Cronograma) */}
              <div className="filter-dropdown-wrap contextual-filter-wrap region-filter-wrap tabs-filter-wrap" onClick={(e) => e.stopPropagation()}>
                <button
                  type="button"
                  className={`filter-card-btn ${activeMenu === 'region' ? 'active' : ''} ${selectedRegions.length > 0 ? 'filtered' : ''}`}
                  onClick={() => setActiveMenu((m) => (m === 'region' ? null : 'region'))}
                  title="Filtrar por región (DRE) del proyecto"
                >
                  <div className="filter-card-copy">
                    <small>Región</small>
                    <span>
                      {selectedRegions.includes('__NONE__')
                        ? 'Ninguna'
                        : selectedRegions.length === 0
                          ? 'Todas las regiones'
                          : selectedRegions.length === 1
                            ? selectedRegions[0]
                            : `${selectedRegions.length} regiones`}
                    </span>
                  </div>
                  <ChevronDown size={14} className="filter-chevron" />
                </button>
                {activeMenu === 'region' && (
                  <div
                    className="filter-card-popover"
                    onClick={(e) => e.stopPropagation()}
                    onWheel={(e) => {
                      e.stopPropagation();
                      const list = e.currentTarget.querySelector('.filter-popover-list') as HTMLElement | null;
                      if (list && e.target !== list && !list.contains(e.target as Node)) {
                        list.scrollTop += e.deltaY;
                      }
                    }}
                    style={{ minWidth: 270 }}
                  >
                    <div className="filter-popover-title filter-popover-title-row">
                      <span>Regiones y sedes</span>
                      {selectedRegions.length > 0 && (
                        <button
                          type="button"
                          className="filter-reset-link"
                          onClick={() => setSelectedRegions((prev) => (prev.length === 0 ? ['__NONE__'] : []))}
                        >
                          Limpiar ({selectedRegions.length})
                        </button>
                      )}
                    </div>
                    <div className="excel-filter-search" style={{ margin: '6px 0 8px' }}>
                      <Search size={13} />
                      <input
                        type="text"
                        placeholder="Buscar región..."
                        value={regionSearch}
                        onChange={(e) => setRegionSearch(e.target.value)}
                        autoFocus
                      />
                      {regionSearch && (
                        <button type="button" onClick={() => setRegionSearch('')} title="Limpiar búsqueda">
                          <X size={12} />
                        </button>
                      )}
                    </div>
                    <div className="filter-popover-list" style={{ maxHeight: 320 }}>
                      <button
                        type="button"
                        className={`filter-item-btn ${selectedRegions.length === 0 ? 'selected' : ''}`}
                        onClick={() => setSelectedRegions((prev) => (prev.length === 0 ? ['__NONE__'] : []))}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '8px 10px',
                          borderRadius: '6px',
                          cursor: 'pointer',
                          background: 'transparent',
                          border: 'none',
                          width: '100%',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span className={`filter-checkbox ${selectedRegions.length === 0 ? 'checked' : ''}`}>
                            {selectedRegions.length === 0 && <Check size={10} strokeWidth={3} />}
                          </span>
                          <span className="filter-item-text">
                            <strong style={{ fontSize: '13px', fontWeight: 600, color: '#0f172a' }}>
                              Todas las regiones
                            </strong>
                          </span>
                        </div>
                        <span className="wbs-level-badge">{totalSedesCount}</span>
                      </button>

                      <div className="filter-popover-group-label" style={{ marginTop: 6 }}>
                        <span>Macro-regiones y sedes</span>
                      </div>

                      {(() => {
                        const q = regionSearch.trim().toLowerCase();
                        const visibleMacros = MACROREGIONES_NACIONAL.map((macro) => {
                          if (!q) return { macro, regiones: macro.regiones };
                          const macroMatch = formatMacroName(macro.name).toLowerCase().includes(q);
                          const matchedRegiones = macroMatch
                            ? macro.regiones
                            : macro.regiones.filter((r) => r.toLowerCase().includes(q));
                          return { macro, regiones: matchedRegiones };
                        }).filter((item) => item.regiones.length > 0);

                        if (q && visibleMacros.length === 0) {
                          return <div className="excel-filter-empty">Sin resultados para "{regionSearch}"</div>;
                        }

                        return visibleMacros.map(({ macro, regiones: visibleRegiones }) => {
                        const totalSedesMacro = macro.regiones.reduce(
                          (acc, reg) => acc + (sedesPorRegion.get(normalizeRegionKey(reg)) || 0),
                          0
                        );
                        const selectedCountInMacro =
                          selectedRegions.length === 0
                            ? macro.regiones.length
                            : macro.regiones.filter((r) => selectedRegions.includes(r)).length;
                        const isAllMacroSelected = macro.regiones.length > 0 && selectedCountInMacro === macro.regiones.length;
                        const isMacroIndeterminate = selectedCountInMacro > 0 && selectedCountInMacro < macro.regiones.length;
                        const isCompChecked = isAllMacroSelected || isMacroIndeterminate;
                        const isExpanded = Boolean(q) || Boolean(expandedMacroIds[macro.id]);

                        return (
                          <div key={macro.id}>
                            <div
                              className={`filter-item-btn filter-item-check ${isCompChecked ? 'selected' : ''}`}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                padding: '7px 8px',
                                borderRadius: '6px',
                                cursor: 'pointer',
                                background: 'transparent',
                                transition: 'background 0.12s ease',
                              }}
                            >
                              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flex: 1, minWidth: 0 }}>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setExpandedMacroIds((p) => ({ ...p, [macro.id]: !p[macro.id] }));
                                  }}
                                  style={{
                                    background: 'none',
                                    border: 'none',
                                    padding: '2px',
                                    margin: '0',
                                    cursor: 'pointer',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    color: '#64748b',
                                    borderRadius: '4px',
                                    flexShrink: 0,
                                    lineHeight: 1,
                                  }}
                                  title={isExpanded ? 'Colapsar macro-región' : 'Desplegar macro-región'}
                                  aria-expanded={isExpanded}
                                >
                                  {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                                </button>
                                <div
                                  style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 8,
                                    flex: 1,
                                    minWidth: 0,
                                    cursor: 'pointer',
                                  }}
                                  onClick={() => toggleMacroRegions(macro.regiones)}
                                  title={formatMacroName(macro.name)}
                                >
                                  <span
                                    className={`filter-checkbox ${isAllMacroSelected ? 'checked' : isMacroIndeterminate ? 'indeterminate' : ''}`}
                                    style={{
                                      flexShrink: 0,
                                      ...(isMacroIndeterminate ? { background: '#0066ff', borderColor: '#0066ff' } : {}),
                                    }}
                                  >
                                    {isAllMacroSelected && <Check size={10} strokeWidth={3} />}
                                    {isMacroIndeterminate && <Minus size={10} strokeWidth={3} color="#ffffff" />}
                                  </span>
                                  <span
                                    className="filter-item-text"
                                    style={{
                                      whiteSpace: 'nowrap',
                                      overflow: 'hidden',
                                      textOverflow: 'ellipsis',
                                      flex: 1,
                                      minWidth: 0,
                                    }}
                                  >
                                    <strong
                                      style={{
                                        fontWeight: 600,
                                        fontSize: '13px',
                                        color: '#0f172a',
                                        whiteSpace: 'nowrap',
                                        overflow: 'hidden',
                                        textOverflow: 'ellipsis',
                                        display: 'block',
                                      }}
                                    >
                                      {formatMacroName(macro.name)}
                                    </strong>
                                  </span>
                                </div>
                              </div>
                              <span className="wbs-level-badge" style={{ marginLeft: 6, flexShrink: 0 }}>
                                {totalSedesMacro}
                              </span>
                            </div>

                            {isExpanded &&
                              visibleRegiones.map((regName) => {
                                const isChecked = selectedRegions.includes(regName);
                                const numSedes = sedesPorRegion.get(normalizeRegionKey(regName)) || 0;
                                const coordinador = getRegionCoordinador(regName);

                                return (
                                  <div
                                    key={regName}
                                    className={`filter-item-btn filter-item-check ${isChecked ? 'selected' : ''}`}
                                    style={{
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'space-between',
                                      padding: '8px 8px',
                                      borderRadius: '6px',
                                      cursor: 'pointer',
                                      background: 'transparent',
                                    }}
                                    onClick={() => toggleRegion(regName)}
                                    title={`${regName} (${numSedes} sedes)${coordinador ? ` · Coord. regional: ${coordinador}` : ''}`}
                                  >
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1, minWidth: 0 }}>
                                      <div style={{ width: 24, flexShrink: 0 }} aria-hidden="true" />
                                      <span className={`filter-checkbox ${isChecked ? 'checked' : ''}`} style={{ flexShrink: 0 }}>
                                        {isChecked && <Check size={10} strokeWidth={3} />}
                                      </span>
                                      <span
                                        className="filter-item-text"
                                        style={{
                                          whiteSpace: 'nowrap',
                                          overflow: 'hidden',
                                          textOverflow: 'ellipsis',
                                          flex: 1,
                                          minWidth: 0,
                                        }}
                                      >
                                        <span
                                          style={{
                                            fontSize: '13px',
                                            lineHeight: 1.35,
                                            color: '#1e293b',
                                            fontWeight: isChecked ? 600 : 500,
                                            whiteSpace: 'nowrap',
                                            overflow: 'hidden',
                                            textOverflow: 'ellipsis',
                                            display: 'block',
                                          }}
                                        >
                                          {regName}
                                        </span>
                                      </span>
                                    </div>
                                    {numSedes > 0 && (
                                      <span className="wbs-level-badge" style={{ marginLeft: 6, flexShrink: 0 }}>
                                        {numSedes}
                                      </span>
                                    )}
                                  </div>
                                );
                              })}
                          </div>
                        );
                      });
                      })()}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', marginLeft: '4px', marginRight: '8px' }}>
              <button
                type="button"
                className={`btn secondary qm-btn-icon ${isFullscreen ? 'active' : ''}`}
                onClick={toggleFullscreen}
                data-tooltip={isFullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'}
                aria-label="Alternar modo pantalla completa"
              >
                {isFullscreen ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
              </button>
              <div className="filter-group-divider" aria-hidden="true" />
              <button type="button" className="btn secondary qm-btn-icon disabled" disabled aria-label="Deshacer">
                <Undo2 size={14} />
              </button>
              <button type="button" className="btn secondary qm-btn-icon disabled" disabled aria-label="Rehacer">
                <Redo2 size={14} />
              </button>
              <div className="filter-group-divider" aria-hidden="true" />
              <button
                type="button"
                className={`btn secondary qm-btn-icon ${showSecondaryFilters ? 'active' : ''}`}
                onClick={() => setShowSecondaryFilters((v) => !v)}
                data-tooltip={showSecondaryFilters ? 'Ocultar segunda fila de filtros' : 'Mostrar segunda fila de filtros'}
                aria-label="Alternar segunda fila de filtros"
              >
                <SlidersHorizontal size={15} />
              </button>
              <button
                type="button"
                className="btn secondary clear-btn qm-btn-icon"
                onClick={() => {
                  setShowSecondaryFilters(false);
                  setAdvancedFiltersOpen(false);
                  setSelectedStates([]);
                  setVencimientosFilter('todos');
                  setSelectedEdtCodes([]);
                  setSelectedRegions([]);
                  setActiveMenu(null);
                }}
                aria-label="Restablecer filtros"
              >
                <RotateCcw size={15} />
              </button>
            </div>

            <div className="view-mode-switcher" style={{ marginLeft: 'auto' }} role="tablist" aria-label="Modo de presentación">
              <button
                type="button"
                className="view-mode-btn active"
                title="Vista Calendario Mensual"
              >
                <CalendarDays size={14} />
                <span>Calendario</span>
              </button>
            </div>
          </nav>

          {/* Segunda fila de filtros (se apertura con el botón de filtros de la fila 1) */}
          {showSecondaryFilters && (
            <ProjectShellFilters>
              <div className="filter-dropdown-wrap wbs-filter-wrap contextual-filter-wrap">
                <button type="button" className="filter-card-btn wbs-card-btn">
                  <div className="filter-card-copy">
                    <small>Nivel</small>
                    <span>Todos los niveles</span>
                  </div>
                  <ChevronDown size={14} className="filter-chevron" />
                </button>
              </div>

              <div className="filter-dropdown-wrap contextual-filter-wrap phase-filter-wrap">
                <button type="button" className="filter-card-btn">
                  <div className="filter-card-copy">
                    <small>Fase</small>
                    <span>Todas las fases</span>
                  </div>
                  <ChevronDown size={14} className="filter-chevron" />
                </button>
              </div>

              <div className="filter-group-divider" aria-hidden="true" />

              <div className="bar-tools-accordion">
                <button
                  type="button"
                  className="btn secondary qm-btn-icon accordion-primary-btn"
                  data-tooltip="Línea base oficial"
                  aria-label="Conmutar visualización de la línea base oficial"
                >
                  <Layers3 size={15} />
                </button>
              </div>

              <div className="filter-group-divider" aria-hidden="true" />

              <button
                type="button"
                className="btn secondary qm-btn-icon"
                data-tooltip="Ajustar anchos de columnas automáticamente"
                aria-label="Ajustar anchos de columnas al contenido"
              >
                <ArrowLeftRight size={14} />
              </button>

              <div className="filter-group-divider" aria-hidden="true" />

              <button
                type="button"
                className={`btn secondary custom-filter-trigger-btn qm-btn-icon ${advancedFiltersOpen ? 'active' : ''}`}
                onClick={() => setAdvancedFiltersOpen((v) => !v)}
                data-tooltip="Filtros avanzados"
                aria-label="Condiciones de filtrado avanzado"
              >
                <SlidersHorizontal size={15} />
              </button>
            </ProjectShellFilters>
          )}

          {/* Panel de Filtros Avanzados (5 columnas, se apertura desde el botón de filtros avanzados de la fila 2) */}
          {advancedFiltersOpen && (
            <div className="advanced-filter-row" role="region" aria-label="Filtros avanzados">
              <div className="advanced-filter-header">
                <div className="advanced-filter-title">
                  <Filter size={15} className="af-title-icon" />
                  <span>Filtros avanzados</span>
                </div>
                <div className="advanced-filter-actions">
                  <button type="button" className="af-btn-add">
                    <Plus size={13} />
                    <span>Agregar condición</span>
                  </button>
                  <button type="button" className="af-btn-reset-all">
                    <RotateCcw size={13} />
                    <span>Limpiar filtros</span>
                  </button>
                  <button
                    type="button"
                    className="af-btn-close"
                    aria-label="Cerrar filtros avanzados"
                    onClick={() => setAdvancedFiltersOpen(false)}
                  >
                    <X size={15} />
                  </button>
                </div>
              </div>

              <div className="af-grid-5">
                <div className="af-col">
                  <div className="af-col-title">
                    <CalendarDays size={14} className="af-col-icon" />
                    <span>Por fechas</span>
                  </div>
                </div>
                <div className="af-col">
                  <div className="af-col-title">
                    <Users size={14} className="af-col-icon" />
                    <span>Sede y responsable</span>
                  </div>
                </div>
                <div className="af-col">
                  <div className="af-col-title">
                    <Flag size={14} className="af-col-icon" />
                    <span>Por estado</span>
                  </div>
                </div>
                <div className="af-col">
                  <div className="af-col-title">
                    <Tag size={14} className="af-col-icon" />
                    <span>Por fase</span>
                  </div>
                </div>
                <div className="af-col">
                  <div className="af-col-title">
                    <MapPin size={14} className="af-col-icon" />
                    <span>Por ubicación</span>
                  </div>
                  <div className="af-col-title" style={{ marginTop: 4 }}>
                    <Layers size={14} className="af-col-icon" />
                    <span>Por componente</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Área central vacía lista para el contenido del nuevo módulo */}
          <div style={{ flex: 1, minHeight: 360 }} />

          {/* Footer de Paginación */}
          <footer className="footer">
            <span>Mostrando 0–0 de 0 registros</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <button
                type="button"
                className="btn secondary"
                style={{ minHeight: '32px', fontSize: '12px' }}
                title="Abrir o cerrar panel de detalles del elemento seleccionado"
              >
                <PanelRightOpen size={14} />
                <span>Ver Detalle</span>
              </button>
            </div>
          </footer>
        </ProjectShellWorkspace>
      </div>
    </div>
  );
}
