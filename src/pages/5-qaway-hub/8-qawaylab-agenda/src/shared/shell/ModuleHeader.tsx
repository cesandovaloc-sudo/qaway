import React, { type ReactNode } from 'react'

export interface ModuleViewOption<T extends string = string> {
  id: T
  label: string
}

export interface ModuleHeaderProps<T extends string = string> {
  title: string
  subtitle: string
  views?: ModuleViewOption<T>[]
  viewMode?: T
  onViewChange?: (view: T) => void
  actions?: ReactNode
}

export function ModuleHeader<T extends string = string>({
  title,
  subtitle,
  views,
  viewMode,
  onViewChange,
  actions,
}: ModuleHeaderProps<T>) {
  const showViewSwitcher = Boolean(views && views.length >= 2 && onViewChange)

  return (
    <div className="flex flex-wrap items-start justify-between gap-4 pb-5 mb-5 border-b border-line-soft">
      <div className="space-y-1">
        <h1 className="agenda-module-h1">{title}</h1>
        <p className="agenda-module-subtitle">{subtitle}</p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {actions}
        {showViewSwitcher && views && onViewChange && (
          <div className="inline-flex items-center bg-surface-subtle p-1 rounded-xl border border-line">
            {views.map((view) => {
              const active = view.id === viewMode
              return (
                <button
                  key={view.id}
                  type="button"
                  data-active={active}
                  onClick={() => onViewChange(view.id)}
                  className={`agenda-view-tab px-3 py-1.5 rounded-lg transition-colors ${
                    active
                      ? 'bg-surface text-main shadow-xs'
                      : 'text-muted hover:text-main'
                  }`}
                >
                  {view.label}
                </button>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
