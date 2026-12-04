import React from 'react'
import { Undo2, Redo2, Save } from 'lucide-react'
import type { SyncMode } from './useModoSync'

export interface SaveHistoryToolbarProps {
  canUndo: boolean
  canRedo: boolean
  onUndo: () => void
  onRedo: () => void
  mode: SyncMode
  onModeChange: (mode: SyncMode) => void
  onSave: () => void
  pendingCount: number
  isSaving: boolean
}

/**
 * Barra estándar de historial, modo de sincronización y guardado (Sección 5.1).
 */
export function SaveHistoryToolbar({
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  mode,
  onModeChange,
  onSave,
  pendingCount,
  isSaving,
}: SaveHistoryToolbarProps) {
  return (
    <div className="agentes-history-toolbar" role="toolbar" aria-label="Historial y guardado">
      <button
        type="button"
        className="agentes-btn agentes-btn-icon"
        onClick={onUndo}
        disabled={!canUndo}
        title="Deshacer (Ctrl+Z)"
        aria-label="Deshacer"
      >
        <Undo2 size={14} />
      </button>

      <button
        type="button"
        className="agentes-btn agentes-btn-icon"
        onClick={onRedo}
        disabled={!canRedo}
        title="Rehacer (Ctrl+Y)"
        aria-label="Rehacer"
      >
        <Redo2 size={14} />
      </button>

      <div className="agentes-mode-toggle" role="group" aria-label="Modo de sincronización">
        <button
          type="button"
          className={mode === 'manual' ? 'is-active' : ''}
          onClick={() => onModeChange('manual')}
          title="Guardar manualmente en Supabase"
        >
          Manual
        </button>
        <button
          type="button"
          className={mode === 'auto' ? 'is-active' : ''}
          onClick={() => onModeChange('auto')}
          title="Sincronizar automáticamente tras editar"
        >
          Auto
        </button>
      </div>

      <button
        type="button"
        className="agentes-btn agentes-btn-primary"
        onClick={onSave}
        disabled={isSaving || pendingCount === 0}
        title={pendingCount > 0 ? 'Guardar cambios en Supabase' : 'Sin cambios pendientes'}
      >
        <Save size={14} />
        <span>{isSaving ? 'Guardando...' : 'Guardar'}</span>
        {pendingCount > 0 && <span className="agentes-save-badge">{pendingCount}</span>}
      </button>
    </div>
  )
}

export default SaveHistoryToolbar
