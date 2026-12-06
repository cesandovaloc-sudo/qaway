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
            ? 'w-full flex items-center justify-between gap-2 bg-white/15 hover:bg-white/20 text-white border border-white/25 rounded-xl px-3 py-2 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-white/40 transition-colors cursor-pointer'
            : 'w-full flex items-center justify-between gap-2 bg-slate-50 hover:bg-white text-slate-800 border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#4f46e5]/30 focus:border-[#4f46e5] transition-colors cursor-pointer'
        }
      >
        <span className="truncate text-left">{selected?.label ?? ''}</span>
        <ChevronDown
          className={`w-4 h-4 shrink-0 transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          } ${isSidebar ? 'text-indigo-100' : 'text-slate-400'}`}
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
                      ? 'bg-indigo-50 text-[#4f46e5] font-bold'
                      : 'text-slate-700 font-medium hover:bg-slate-50'
                  }`}
                >
                  <span className="truncate">{opt.label}</span>
                  {isSelected && <Check className="w-3.5 h-3.5 shrink-0 text-[#4f46e5]" />}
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
