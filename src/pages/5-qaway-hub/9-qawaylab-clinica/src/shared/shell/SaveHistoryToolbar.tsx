import { Maximize2, Minimize2, Undo2, Redo2, Save } from 'lucide-react'
import type { ModoSync } from './useModoSync'

export interface ViewOption<T extends string = string> {
  id: T
  label: string
}

interface SaveHistoryToolbarProps<T extends string = string> {
  isFullscreen: boolean
  onToggleFullscreen: () => void
  canUndo: boolean
  canRedo: boolean
  onUndo?: (() => void) | undefined
  onRedo?: (() => void) | undefined
  modo: ModoSync
  onToggleModo: () => void
  onSave?: (() => void) | undefined
  views?: ViewOption<T>[] | undefined
  activeView?: T | undefined
  onChangeView?: ((view: T) => void) | undefined
}

export default function SaveHistoryToolbar<T extends string = string>({
  isFullscreen,
  onToggleFullscreen,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  modo,
  onToggleModo,
  onSave,
  views,
  activeView,
  onChangeView,
}: SaveHistoryToolbarProps<T>) {
  const showViewSwitcher = Boolean(views && views.length >= 2)

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-2.5 border-b border-line bg-ink-2/70">
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={onToggleFullscreen}
          className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-ink px-2.5 py-1.5 text-xs font-semibold text-muted-bright hover:text-slate-900 transition-colors"
          title={isFullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'}
        >
          {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
        </button>

        <span className="h-4 w-px bg-line mx-0.5" />

        <button
          type="button"
          onClick={onUndo}
          disabled={!canUndo || !onUndo}
          className="inline-flex items-center gap-1 rounded-lg border border-line bg-ink px-2.5 py-1.5 text-xs font-semibold text-muted-bright hover:text-slate-900 disabled:opacity-40 disabled:pointer-events-none transition-colors"
          title="Deshacer"
        >
          <Undo2 className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={onRedo}
          disabled={!canRedo || !onRedo}
          className="inline-flex items-center gap-1 rounded-lg border border-line bg-ink px-2.5 py-1.5 text-xs font-semibold text-muted-bright hover:text-slate-900 disabled:opacity-40 disabled:pointer-events-none transition-colors"
          title="Rehacer"
        >
          <Redo2 className="w-3.5 h-3.5" />
        </button>

        <span className="h-4 w-px bg-line mx-0.5" />

        <button
          type="button"
          onClick={onToggleModo}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
            modo === 'auto'
              ? 'border-success/30 bg-success/10 text-success'
              : 'border-line bg-ink text-muted-bright hover:text-slate-900'
          }`}
          title="Cambiar modo de guardado"
        >
          {modo === 'auto' ? 'Sync Auto' : 'Sync Manual'}
        </button>

        {onSave && (
          <button
            type="button"
            onClick={onSave}
            className="inline-flex items-center gap-1.5 rounded-lg bg-accent hover:bg-accent-hover px-3 py-1.5 text-xs font-semibold text-white transition-colors"
          >
            <Save className="w-3.5 h-3.5" />
            Guardar
          </button>
        )}
      </div>

      {showViewSwitcher && views && onChangeView && (
        <div className="inline-flex items-center rounded-xl border border-line bg-ink p-0.5 gap-0.5">
          {views.map((v) => {
            const active = activeView === v.id
            return (
              <button
                key={v.id}
                type="button"
                onClick={() => onChangeView(v.id)}
                className={`qw-view-btn rounded-lg px-3 py-1 transition-colors ${
                  active ? 'bg-accent text-white font-bold' : 'text-muted-bright hover:text-slate-900'
                }`}
              >
                {v.label}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
