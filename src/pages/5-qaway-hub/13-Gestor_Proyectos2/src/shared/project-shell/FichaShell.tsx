import React, { useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';

export interface FichaMetaItem {
  id: string;
  icon?: React.ReactNode;
  label: string;
  value: React.ReactNode;
}

export interface FichaTabItem {
  id: string;
  label: string;
  count?: number;
}

export interface FichaShellProps {
  /** Acción al pulsar el botón volver (←) */
  onBack?: () => void;
  backLabel?: string;
  /** Acción al pulsar el botón avanzar (→) */
  onForward?: () => void;
  forwardLabel?: string;
  /** Ícono principal de la ficha */
  icon?: React.ReactNode;
  /** Etiqueta superior de tipo (ej. "Paquete de trabajo", "Componente", "Sede") */
  eyebrow?: string;
  /** Código identificador opcional (ej. "1.1", "SED-001") */
  code?: string;
  /** Título principal de la ficha */
  title: string;
  /** Subtítulo o descripción corta bajo el título */
  subtitle?: string;
  /** Badge de estado en la cabecera */
  statusBadge?: React.ReactNode;
  /** Botones de acción en el extremo derecho de la cabecera */
  headerActions?: React.ReactNode;
  /** Contenido izquierdo del bloque superior ejecutivo */
  summaryLeft?: React.ReactNode;
  /** Título de la tarjeta de avance (ej. "Avance del elemento") */
  progressTitle?: string;
  /** Porcentaje de avance (0 - 100) */
  progressPercent?: number;
  /** Si se provee, la barra de avance se vuelve editable con el slider oficial */
  onProgressChange?: (nextPercent: number) => void;
  /** Nota informativa opcional bajo el progreso (ej. rollup) */
  progressHint?: string;
  /** Grilla de metadatos clave bajo la barra de avance */
  metaItems?: FichaMetaItem[];
  /** Contenido adicional opcional debajo de metaItems en la tarjeta derecha */
  summaryRightExtra?: React.ReactNode;
  /** Pestañas de navegación de la ficha */
  tabs?: FichaTabItem[];
  activeTab?: string;
  onTabChange?: (tabId: string) => void;
  /** Contenido principal del workspace según la pestaña activa */
  children: React.ReactNode;
  /** Columna derecha independiente de las pestañas (cápsula lateral de resumen/accesos) */
  sideContent?: React.ReactNode;
  /** Pie de página opcional con acciones (ej. Eliminar, Cancelar, Guardar) */
  footer?: React.ReactNode;
  className?: string;
}

/**
 * Molde base universal para Fichas de detalle dentro del shell de Gestor de Proyectos.
 * Vive en `shared/project-shell` para garantizar consistencia visual, tipográfica y
 * espacial entre módulos (Cronograma, Resumen, Sedes, Equipo, Tareas, etc.).
 */
export default function FichaShell({
  onBack,
  backLabel = 'Volver',
  onForward,
  forwardLabel = 'Avanzar',
  icon,
  eyebrow,
  code,
  title,
  subtitle,
  statusBadge,
  headerActions,
  summaryLeft,
  progressTitle = 'Avance',
  progressPercent,
  onProgressChange,
  progressHint,
  metaItems = [],
  summaryRightExtra,
  tabs = [],
  activeTab,
  onTabChange,
  children,
  sideContent,
  footer,
  className = '',
}: FichaShellProps) {
  const bodyRef = useRef<HTMLDivElement>(null);
  const [lockedMinHeight, setLockedMinHeight] = useState<number>(630);

  useLayoutEffect(() => {
    const el = bodyRef.current;
    if (!el) return;
    const h = el.scrollHeight;
    if (h > lockedMinHeight) {
      setLockedMinHeight(h);
    }
  }, [activeTab, children, lockedMinHeight]);

  const safeProgress =
    typeof progressPercent === 'number'
      ? Math.max(0, Math.min(100, Math.round(progressPercent)))
      : undefined;

  return (
    <div className={`shell ficha-shell ${className}`.trim()}>
      {/* Cabecera presencial de la Ficha (sin botón ojito ni barra de filtros) */}
      <header className="ficha-header">
        <div className="ficha-header-left">
          {onBack && (
            <button
              type="button"
              className="ficha-back-btn"
              onClick={onBack}
              aria-label={backLabel}
              title={backLabel}
            >
              <ArrowLeft size={18} aria-hidden="true" />
            </button>
          )}
          {onForward && (
            <button
              type="button"
              className="ficha-back-btn"
              onClick={onForward}
              aria-label={forwardLabel}
              title={forwardLabel}
            >
              <ArrowRight size={18} aria-hidden="true" />
            </button>
          )}
          {icon && <span className="ficha-icon-badge" aria-hidden="true">{icon}</span>}
          <div className="ficha-title-block">
            {(eyebrow || code) && (
              <div className="ficha-eyebrow">
                {eyebrow && <span>{eyebrow}</span>}
                {eyebrow && code && <span aria-hidden="true">·</span>}
                {code && <span className="ficha-code-tag">{code}</span>}
              </div>
            )}
            <h1>{title}</h1>
            {subtitle && <p className="ficha-subtitle">{subtitle}</p>}
          </div>
        </div>

        {(statusBadge || headerActions) && (
          <div className="ficha-header-actions">
            {statusBadge}
            {headerActions}
          </div>
        )}
      </header>

      {/* Bloque superior ejecutivo de 2 columnas */}
      {(summaryLeft || safeProgress !== undefined || metaItems.length > 0) && (
        <section className="ficha-hero-grid" aria-label="Resumen de la ficha">
          {summaryLeft && <div className="ficha-card ficha-hero-left">{summaryLeft}</div>}

          {(safeProgress !== undefined || metaItems.length > 0 || summaryRightExtra) && (
            <div className="ficha-card ficha-hero-right">
              {safeProgress !== undefined && (
                <div className="ficha-progress-block">
                  <div className="ficha-progress-label-row">
                    <span className="ficha-progress-label">{progressTitle}</span>
                    {progressHint && <span className="ficha-progress-hint">{progressHint}</span>}
                  </div>
                  <div className="ficha-progress-row">
                    <strong>{safeProgress}%</strong>
                    {onProgressChange ? (
                      <input
                        type="range"
                        min={0}
                        max={100}
                        step={1}
                        value={safeProgress}
                        onChange={(e) => onProgressChange(Number(e.target.value))}
                        aria-label={progressTitle}
                        className="drawer-progress-range"
                        style={{
                          marginTop: 0,
                          flex: 1,
                          background: `linear-gradient(to right, #2563eb ${safeProgress}%, #e2e8f0 ${safeProgress}%)`,
                        }}
                      />
                    ) : (
                      <div
                        className="ficha-progress-track"
                        role="progressbar"
                        aria-valuenow={safeProgress}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-label={progressTitle}
                      >
                        <span className="ficha-progress-fill" style={{ width: `${safeProgress}%` }} />
                      </div>
                    )}
                  </div>
                </div>
              )}

              {metaItems.length > 0 && (
                <div className="ficha-meta-grid">
                  {metaItems.map((m) => (
                    <div key={m.id} className="ficha-meta-item">
                      {m.icon && <span className="ficha-meta-icon" aria-hidden="true">{m.icon}</span>}
                      <div className="ficha-meta-copy">
                        <span className="ficha-meta-label">{m.label}</span>
                        <strong className="ficha-meta-value">{m.value}</strong>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {summaryRightExtra}
            </div>
          )}
        </section>
      )}

      {/* Cuerpo en dos columnas cuando hay cápsula lateral independiente */}
      <div className={`ficha-body-grid ${sideContent ? 'has-side' : ''}`.trim()}>
        {/* Columna principal: Workspace blanco con pestañas subrayadas */}
        <section className="workspace ficha-workspace">
          {tabs.length > 0 && (
            <nav className="tabs ficha-tabs" role="tablist" aria-label="Secciones de la ficha">
              <div className="tabs-list">
                {tabs.map((t) => {
                  const isActive = activeTab === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      className={isActive ? 'active' : ''}
                      onClick={() => onTabChange?.(t.id)}
                    >
                      {t.label}
                      {typeof t.count === 'number' && <span>({t.count})</span>}
                    </button>
                  );
                })}
              </div>
            </nav>
          )}

          <div
            ref={bodyRef}
            className="ficha-workspace-body"
            style={{ minHeight: `${lockedMinHeight}px` }}
          >
            {children}
          </div>

          {footer && <footer className="ficha-footer">{footer}</footer>}
        </section>

        {/* Columna derecha: cápsula independiente de las pestañas */}
        {sideContent && (
          <aside className="ficha-side-rail" aria-label="Información complementaria">
            {sideContent}
          </aside>
        )}
      </div>
    </div>
  );
}
