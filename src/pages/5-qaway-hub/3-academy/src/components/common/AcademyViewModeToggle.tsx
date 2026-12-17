import { LayoutGrid, List, Table2 } from 'lucide-react'

export type AcademyViewMode = 'table' | 'grid' | 'list'

interface AcademyViewModeToggleProps {
  value: AcademyViewMode
  onChange: (mode: AcademyViewMode) => void
  className?: string
}

const VIEW_OPTIONS: { mode: AcademyViewMode; title: string; Icon: typeof Table2 }[] = [
  { mode: 'table', title: 'Vista en tabla', Icon: Table2 },
  { mode: 'grid', title: 'Vista en cuadrícula', Icon: LayoutGrid },
  { mode: 'list', title: 'Vista en lista', Icon: List },
]

export default function AcademyViewModeToggle({
  value,
  onChange,
  className = '',
}: AcademyViewModeToggleProps) {
  return (
    <div
      className={`inline-flex h-10 shrink-0 items-center rounded-lg border border-surface-200 bg-white p-1 ${className}`.trim()}
      role="group"
      aria-label="Modo de visualización"
    >
      {VIEW_OPTIONS.map(({ mode, title, Icon }) => {
        const active = value === mode
        return (
          <button
            key={mode}
            type="button"
            onClick={() => onChange(mode)}
            className={`flex h-8 w-8 items-center justify-center rounded-md transition-colors cursor-pointer ${
              active
                ? 'bg-primary-600 text-white'
                : 'text-surface-500 hover:bg-surface-100 hover:text-surface-900'
            }`}
            data-tooltip={title}
            aria-label={title}
            aria-pressed={active}
          >
            <Icon className="h-4 w-4" />
          </button>
        )
      })}
    </div>
  )
}
