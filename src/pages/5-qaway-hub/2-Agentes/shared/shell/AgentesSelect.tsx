import React, { useState, useRef, useEffect } from 'react'
import { ChevronDown, Check } from 'lucide-react'

export interface AgentesSelectOption {
  value: string
  label: string
}

export interface AgentesSelectProps {
  value: string
  onChange: (value: string) => void
  options: AgentesSelectOption[]
  variant?: 'sidebar' | 'surface'
  className?: string
  ariaLabel?: string
}

/**
 * Desplegable unificado para Agentes Studio (reemplaza <select> nativo).
 * Soporta variante 'sidebar' (fondo índigo) y 'surface' (fondo claro).
 */
export function AgentesSelect({
  value,
  onChange,
  options,
  variant = 'surface',
  className = '',
  ariaLabel
}: AgentesSelectProps) {
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  const selected = options.find(o => o.value === value) || options[0]

  useEffect(() => {
    if (!open) return
    const handlePointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', handlePointerDown)
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  const isSidebar = variant === 'sidebar'

  return (
    <div ref={containerRef} className={`relative ${className}`.trim()}>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => setOpen(prev => !prev)}
        className={
          isSidebar
            ? 'w-full flex items-center justify-between gap-2 bg-[var(--ag-sidebar-control)] hover:bg-[var(--ag-sidebar-control-hover)] text-white border border-white/15 rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[var(--ag-color-primary)]/50 transition-colors cursor-pointer'
            : 'w-full flex items-center justify-between gap-2 bg-[#F8FAFC] hover:bg-white text-[var(--ag-color-ink)] border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[var(--ag-color-primary)]/30 focus:border-[var(--ag-color-primary)] transition-colors cursor-pointer'
        }
      >
        <span className="truncate text-left">{selected?.label ?? ''}</span>
        <ChevronDown
          className={`w-4 h-4 shrink-0 transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          } ${isSidebar ? 'text-slate-400' : 'text-[var(--ag-color-muted)]'}`}
        />
      </button>

      {open && (
        <ul
          role="listbox"
          className={
            isSidebar
              ? 'absolute left-0 right-0 mt-1.5 z-50 bg-white border border-slate-200 rounded-xl shadow-xl py-1 max-h-60 overflow-y-auto'
              : 'absolute left-0 right-0 mt-1.5 z-50 bg-white border border-slate-200 rounded-xl shadow-lg py-1 max-h-60 overflow-y-auto'
          }
        >
          {options.map(opt => {
            const isSelected = opt.value === value
            return (
              <li key={opt.value} role="option" aria-selected={isSelected}>
                <button
                  type="button"
                  onClick={() => {
                    onChange(opt.value)
                    setOpen(false)
                  }}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2 text-xs text-left transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[var(--ag-color-primary-soft)] text-[var(--ag-color-primary)] font-bold'
                      : 'text-[var(--ag-color-ink)] font-medium hover:bg-slate-50'
                  }`}
                >
                  <span className="truncate">{opt.label}</span>
                  {isSelected && <Check className="w-3.5 h-3.5 shrink-0 text-[var(--ag-color-primary)]" />}
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

export default AgentesSelect
