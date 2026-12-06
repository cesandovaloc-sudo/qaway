import React from 'react'
import { Maximize2, Minimize2, Redo2, RotateCcw, Save, Undo2 } from 'lucide-react'

export interface SaveHistoryToolbarProps {
  isFullscreen?: boolean
  onToggleFullscreen?: () => void
  canUndo?: boolean
  canRedo?: boolean
  onUndo?: () => void
  onRedo?: () => void
  hasUnsavedChanges?: boolean
  isSaving?: boolean
  onSave?: () => void
  onResetFilters?: () => void
  filtersSlot?: React.ReactNode
  viewSwitcherSlot?: React.ReactNode
}

/**
 * Barra estándar de herramientas:
 * [Fullscreen] | [Undo] [Redo] | [Save] | [Filtros] [Reset] ... [ViewSwitcher]
 */
export default function SaveHistoryToolbar({
  isFullscreen = false,
  onToggleFullscreen,
  canUndo = false,
  canRedo = false,
  onUndo,
  onRedo,
  hasUnsavedChanges = false,
  isSaving = false,
  onSave,
  onResetFilters,
  filtersSlot,
  viewSwitcherSlot,
}: SaveHistoryToolbarProps) {
  return (
    <div className="inv-sync-toolbar">
      {onToggleFullscreen ? (
        <button
          type="button"
          className="btn"
          onClick={onToggleFullscreen}
          title={isFullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'}
        >
          {isFullscreen ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
        </button>
      ) : null}

      {onUndo || onRedo ? (
        <div className="flex items-center gap-1">
          <button
            type="button"
            className="btn"
            disabled={!canUndo}
            onClick={onUndo}
            title="Deshacer"
          >
            <Undo2 size={15} />
          </button>
          <button
            type="button"
            className="btn"
            disabled={!canRedo}
            onClick={onRedo}
            title="Rehacer"
          >
            <Redo2 size={15} />
          </button>
        </div>
      ) : null}

      {onSave ? (
        <button
          type="button"
          className={`btn ${hasUnsavedChanges ? 'primary' : ''}`}
          disabled={isSaving || !hasUnsavedChanges}
          onClick={onSave}
        >
          <Save size={15} />
          <span>{isSaving ? 'Guardando...' : 'Guardar'}</span>
        </button>
      ) : null}

      {filtersSlot}

      {onResetFilters ? (
        <button type="button" className="btn" onClick={onResetFilters} title="Restablecer filtros">
          <RotateCcw size={14} />
          <span>Reset</span>
        </button>
      ) : null}

      {viewSwitcherSlot}
    </div>
  )
}
