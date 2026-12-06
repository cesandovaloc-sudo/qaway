export interface ViewOption<T extends string = string> {
  id: T
  label: string
}

export interface ViewSwitcherProps<T extends string = string> {
  views: ViewOption<T>[]
  activeView: T
  onChange: (view: T) => void
}

/**
 * Selector de vistas alineado a la derecha.
 * Regla del estándar: si el módulo tiene 1 sola vista, NO se renderiza.
 */
export default function ViewSwitcher<T extends string = string>({
  views,
  activeView,
  onChange,
}: ViewSwitcherProps<T>) {
  if (views.length < 2) return null

  return (
    <div className="inv-view-switcher" role="tablist" aria-label="Vistas del módulo">
      {views.map((view) => {
        const isActive = view.id === activeView
        return (
          <button
            key={view.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(view.id)}
            className={`inv-view-tab ${isActive ? 'is-active' : ''}`}
          >
            {view.label}
          </button>
        )
      })}
    </div>
  )
}
