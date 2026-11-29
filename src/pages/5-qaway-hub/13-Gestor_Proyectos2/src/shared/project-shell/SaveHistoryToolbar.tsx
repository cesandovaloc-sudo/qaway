import React from 'react';
import { Redo2, Save, Undo2 } from 'lucide-react';

export interface SaveHistoryToolbarProps {
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  showSave?: boolean;
  pendingCount?: number;
  isSaving?: boolean;
  onSave?: () => void;
  saveTooltip?: string;
}

/**
 * Grupo estándar de Deshacer, Rehacer y Guardar para la barra de herramientas
 * de todos los módulos del Gestor de Proyectos.
 */
export default function SaveHistoryToolbar({
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  showSave = true,
  pendingCount = 0,
  isSaving = false,
  onSave,
  saveTooltip,
}: SaveHistoryToolbarProps) {
  const resolvedSaveTooltip =
    saveTooltip ||
    (isSaving
      ? 'Guardando cambios...'
      : pendingCount > 0
      ? `Guardar ${pendingCount} cambio(s) pendiente(s)`
      : 'Todos los cambios están guardados');

  return (
    <>
      <span
        style={{ display: 'inline-flex', gap: '6px' }}
        data-tooltip={!canUndo ? 'No hay cambios para deshacer' : 'Deshacer último cambio (Ctrl+Z)'}
      >
        <button
          type="button"
          className={`btn secondary qm-btn-icon ${!canUndo ? 'disabled' : ''}`}
          onClick={(e) => {
            e.stopPropagation();
            onUndo();
          }}
          disabled={!canUndo}
          aria-label="Deshacer último cambio"
        >
          <Undo2 size={14} />
        </button>
      </span>
      <span
        style={{ display: 'inline-flex' }}
        data-tooltip={!canRedo ? 'No hay cambios para rehacer' : 'Rehacer último cambio (Ctrl+Y)'}
      >
        <button
          type="button"
          className={`btn secondary qm-btn-icon ${!canRedo ? 'disabled' : ''}`}
          onClick={(e) => {
            e.stopPropagation();
            onRedo();
          }}
          disabled={!canRedo}
          aria-label="Adelantar o rehacer último cambio"
        >
          <Redo2 size={14} />
        </button>
      </span>
      {showSave && (
        <>
          <div className="filter-group-divider" aria-hidden="true" />
          <span style={{ display: 'inline-flex' }} data-tooltip={resolvedSaveTooltip}>
            <button
              type="button"
              className={`btn ${pendingCount > 0 ? 'primary' : 'secondary'} qm-btn-icon`}
              style={{ position: 'relative' }}
              disabled={isSaving || pendingCount === 0 || !onSave}
              onClick={(e) => {
                e.stopPropagation();
                onSave?.();
              }}
              aria-label="Guardar cambios"
            >
              <Save size={15} />
              {pendingCount > 0 && (
                <span className="custom-filter-counter-badge">{pendingCount}</span>
              )}
            </button>
          </span>
        </>
      )}
    </>
  );
}
