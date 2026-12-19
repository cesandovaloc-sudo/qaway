import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Check, ChevronDown, Search } from 'lucide-react'

export interface AcademySelectOption {
  value: string
  label: string
  description?: string
  searchText?: string
}

interface AcademySelectProps {
  id?: string
  ariaLabel?: string
  value: string
  options: AcademySelectOption[]
  onChange: (value: string) => void
  placeholder?: string
  disabled?: boolean
  searchable?: boolean
  searchPlaceholder?: string
  emptyMessage?: string
  leadingIcon?: React.ReactNode
  footerAction?: React.ReactNode
  className?: string
  ariaInvalid?: boolean
}

function normalizeText(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

export default function AcademySelect({
  id,
  ariaLabel,
  value,
  options,
  onChange,
  placeholder = 'Seleccionar...',
  disabled = false,
  searchable = false,
  searchPlaceholder = 'Buscar...',
  emptyMessage = 'Aún no hay opciones',
  leadingIcon,
  footerAction,
  className = '',
  ariaInvalid = false,
}: AcademySelectProps) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [menuPos, setMenuPos] = useState<{ top: number; left: number; width: number; openUp: boolean } | null>(null)
  const wrapRef = useRef<HTMLDivElement | null>(null)
  const menuRef = useRef<HTMLDivElement | null>(null)
  const searchRef = useRef<HTMLInputElement | null>(null)

  const updatePosition = useCallback(() => {
    if (!wrapRef.current) return
    const rect = wrapRef.current.getBoundingClientRect()
    const spaceBelow = window.innerHeight - rect.bottom
    const openUp = spaceBelow < 240 && rect.top > spaceBelow
    setMenuPos({
      top: openUp ? rect.top - 6 : rect.bottom + 6,
      left: rect.left,
      width: Math.max(rect.width, 210),
      openUp,
    })
  }, [])

  const selectedOption = useMemo(
    () => options.find((opt) => opt.value === value) || null,
    [options, value]
  )

  const filteredOptions = useMemo(() => {
    const q = searchable ? normalizeText(query) : ''
    if (!q) return options
    return options.filter((opt) => {
      const target = normalizeText(`${opt.label} ${opt.searchText || ''} ${opt.value}`)
      return target.includes(q)
    })
  }, [options, query, searchable])

  useEffect(() => {
    if (!open) return
    updatePosition()
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node
      if (
        wrapRef.current &&
        !wrapRef.current.contains(target) &&
        (!menuRef.current || !menuRef.current.contains(target))
      ) {
        setOpen(false)
        setQuery('')
      }
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        setQuery('')
      }
    }
    window.addEventListener('resize', updatePosition)
    window.addEventListener('scroll', updatePosition, true)
    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('resize', updatePosition)
      window.removeEventListener('scroll', updatePosition, true)
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open, updatePosition])

  useEffect(() => {
    if (open && searchable) {
      const t = setTimeout(() => searchRef.current?.focus(), 20)
      return () => clearTimeout(t)
    }
  }, [open, searchable])

  useEffect(() => {
    if (disabled && open) {
      setOpen(false)
      setQuery('')
    }
  }, [disabled, open])

  return (
    <div ref={wrapRef} data-acad-menu className={`relative ${className}`}>
      <button
        id={id}
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-invalid={ariaInvalid || undefined}
        disabled={disabled}
        onClick={() => !disabled && setOpen((prev) => !prev)}
        className={`flex min-h-[38px] w-full items-center justify-between gap-2 rounded-lg border px-3.5 py-2 text-left text-[13px] transition-colors ${
          disabled
            ? 'cursor-not-allowed border-surface-200 bg-surface-100 text-surface-500'
            : open
              ? 'border-primary-600 bg-white text-surface-900 ring-3 ring-primary-600/15'
              : ariaInvalid
                ? 'cursor-pointer border-red-400 bg-white text-surface-900 ring-3 ring-red-500/12 hover:border-red-500'
                : 'cursor-pointer border-surface-300 bg-white text-surface-900 hover:border-surface-400'
        }`}
      >
        <span className="flex min-w-0 flex-1 items-center gap-2.5">
          {leadingIcon && <span className="shrink-0 text-surface-400">{leadingIcon}</span>}
          <span className={`truncate ${selectedOption ? 'font-medium' : 'text-surface-400'}`}>
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-surface-400 transition-transform duration-150 ${
            open ? 'rotate-180 text-primary-600' : ''
          }`}
        />
      </button>

      {open && !disabled && menuPos && createPortal(
        <div
          ref={menuRef}
          role="listbox"
          data-acad-menu
          style={{
            position: 'fixed',
            top: menuPos.top,
            left: menuPos.left,
            width: menuPos.width,
            transform: menuPos.openUp ? 'translateY(-100%)' : undefined,
          }}
          className="academy-app-root z-[80] overflow-hidden rounded-xl border border-surface-200 !bg-white shadow-lg"
        >
          {searchable && (
            <div className="border-b border-surface-100 p-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-surface-400" />
                <input
                  ref={searchRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={searchPlaceholder}
                  className="w-full rounded-lg border border-surface-200 bg-surface-50 py-1.5 pr-3 pl-8 text-sm text-surface-900 placeholder:text-surface-400 focus:border-primary-600 focus:bg-white focus:outline-none"
                />
              </div>
            </div>
          )}

          <div className="max-h-[240px] overflow-y-auto p-1.5">
            {filteredOptions.length === 0 ? (
              <div className="px-3 py-4 text-center text-sm text-surface-400">
                {options.length === 0 ? emptyMessage : 'Sin coincidencias'}
              </div>
            ) : (
              filteredOptions.map((opt) => {
                const isSelected = opt.value === value
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => {
                      onChange(opt.value)
                      setOpen(false)
                      setQuery('')
                    }}
                    className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-[13px] transition-colors ${
                      isSelected
                        ? 'bg-primary-50 font-semibold text-primary-700'
                        : 'text-surface-700 hover:bg-surface-50 hover:text-surface-900'
                    }`}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate">{opt.label}</span>
                      {opt.description && (
                        <span
                          className={`mt-0.5 block text-[11.5px] font-normal leading-snug ${
                            isSelected ? 'text-primary-600/90' : 'text-surface-500'
                          }`}
                        >
                          {opt.description}
                        </span>
                      )}
                    </span>
                    {isSelected && <Check className="h-4 w-4 shrink-0 text-primary-600" />}
                  </button>
                )
              })
            )}
          </div>
          {footerAction && (
            <div className="border-t border-surface-100 p-1.5 bg-surface-50/70">
              {footerAction}
            </div>
          )}
        </div>,
        document.body
      )}
    </div>
  )
}
