import React from 'react'

interface ViewItem {
  id: string
  label: string
}

interface ViewSwitcherProps {
  views?: ViewItem[]
  value?: string
  onChange?: (id: string) => void
}

/**
 * Selector de vistas a la derecha de la barra de herramientas del módulo.
 * Estándar Hub §2.3: se muestra automáticamente solo cuando el módulo tiene
 * 2 o más vistas; con 1 sola vista no se renderiza nada.
 */
export default function ViewSwitcher({ views = [], value, onChange }: ViewSwitcherProps) {
  if (!Array.isArray(views) || views.length < 2) return null
  return (
    <div className="flex items-center gap-1 ml-auto">
      {views.map((v) => {
        const active = v.id === value
        return (
          <button
            key={v.id}
            type="button"
            onClick={() => onChange && onChange(v.id)}
            className={`h-[30px] px-2.5 rounded-lg text-[12.5px] font-semibold transition-colors ${
              active
                ? 'bg-zinc-900 text-white'
                : 'bg-white text-zinc-600 hover:bg-zinc-50 border border-zinc-200/80'
            }`}
          >
            {v.label}
          </button>
        )
      })}
    </div>
  )
}