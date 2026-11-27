import { useEffect, useRef, useState } from 'react';
import type React from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  CalendarDays,
  ChartNoAxesColumnIncreasing,
  CheckCircle2,
  ChevronDown,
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
  PanelRightOpen,
  Plus,
  Redo2,
  RotateCcw,
  SlidersHorizontal,
  Tag,
  Undo2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { ProjectShellFilters, ProjectShellHeader, ProjectShellWorkspace } from '../../shared/project-shell';
import '../../shared/workspace.css';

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

              <div className="filter-dropdown-wrap estado-filter-wrap tabs-filter-wrap">
                <button type="button" className="filter-card-btn estado-card-btn">
                  <div className="filter-card-copy">
                    <small>Estado</small>
                    <span>Todos los estados</span>
                  </div>
                  <ChevronDown size={14} className="filter-chevron" />
                </button>
              </div>

              <div className="filter-dropdown-wrap comp-filter-wrap tabs-filter-wrap">
                <button type="button" className="filter-card-btn">
                  <div className="filter-card-copy">
                    <small>Componente / Producto</small>
                    <span>Todos los componentes</span>
                  </div>
                  <ChevronDown size={14} className="filter-chevron" />
                </button>
              </div>

              <div className="filter-dropdown-wrap contextual-filter-wrap region-filter-wrap tabs-filter-wrap">
                <button type="button" className="filter-card-btn">
                  <div className="filter-card-copy">
                    <small>Región</small>
                    <span>Todas las regiones</span>
                  </div>
                  <ChevronDown size={14} className="filter-chevron" />
                </button>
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
