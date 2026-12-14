import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useOutletContext } from 'react-router-dom'
import { LayoutDashboard, Users, Syringe, BellRing, Calendar, Receipt, Settings } from 'lucide-react'
import SaveHistoryToolbar, { type ViewOption } from './SaveHistoryToolbar'
import { useModoSync } from './useModoSync'
import type { ClinicaLayoutContext } from './ClinicaLayout'
import { useClinica } from '../../clinica/context/ClinicaContext'
import { MODULE_LABELS } from '../../config/navigation'
import type { ClinicaModuleSlug } from '../../config/routes'

const MODULE_ICON_MAP = {
  resumen: LayoutDashboard,
  pacientes: Users,
  vacunas: Syringe,
  recordatorios: BellRing,
  citas: Calendar,
  cobros: Receipt,
  configuracion: Settings,
} as const

interface WorkspaceShellProps<TView extends string = string> {
  moduleSlug: ClinicaModuleSlug
  title?: string | undefined
  subtitle?: string | undefined
  headerAction?: ReactNode | undefined
  totalCount: number
  visibleCount?: number | undefined
  footerAction?: ReactNode | undefined
  views?: ViewOption<TView>[] | undefined
  activeView?: TView | undefined
  onChangeView?: ((view: TView) => void) | undefined
  children: ReactNode
}

export interface FooterButtonProps {
  to?: string
  onClick?: () => void
  variant?: 'neutral' | 'accent'
  children: ReactNode
}

export function FooterButton({ to, onClick, variant = 'neutral', children }: FooterButtonProps) {
  const base = 'qw-btn inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-sm transition-colors'
  const styles =
    variant === 'accent'
      ? 'bg-accent hover:bg-accent-hover text-white'
      : 'border border-line bg-ink text-slate-900 hover:bg-ink-3'
  const className = `${base} ${styles}`
  if (to) {
    return (
      <Link to={to} className={className}>
        {children}
      </Link>
    )
  }
  return (
    <button type="button" onClick={onClick} className={className}>
      {children}
    </button>
  )
}

export default function WorkspaceShell<TView extends string = string>({
  moduleSlug,
  title,
  subtitle,
  headerAction,
  totalCount,
  visibleCount,
  footerAction,
  views,
  activeView,
  onChangeView,
  children,
}: WorkspaceShellProps<TView>) {
  const { showToast } = useClinica()
  const layout = useOutletContext<ClinicaLayoutContext | undefined>()
  const sync = useModoSync()

  const meta = MODULE_LABELS[moduleSlug]
  const ModuleIcon = MODULE_ICON_MAP[moduleSlug]
  const shown = visibleCount ?? totalCount
  const rangeStart = totalCount === 0 || shown === 0 ? 0 : 1

  return (
    <div className="bg-ink border border-line rounded-2xl shadow-xs flex flex-col min-h-[calc(100dvh-6.5rem)] overflow-hidden">
      {/* ModuleHeader uniforme con ícono de módulo */}
      <div className="px-5 py-4 border-b border-line flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3.5 min-w-0">
          <span className="w-10 h-10 rounded-xl bg-accent-soft border border-accent-line flex items-center justify-center shrink-0">
            <ModuleIcon className="w-5 h-5 text-accent" />
          </span>
          <div className="min-w-0">
            <h1 className="qw-shell-h1 text-slate-900 truncate">{title ?? meta.title}</h1>
            <p className="qw-shell-subtitle text-muted mt-0.5 truncate">{subtitle ?? meta.subtitle}</p>
          </div>
        </div>
        {headerAction && <div className="shrink-0">{headerAction}</div>}
      </div>

      {/* Fila estándar: Fullscreen | Undo Redo | Sync / Save ... ViewSwitcher */}
      <SaveHistoryToolbar
        isFullscreen={layout?.isFullscreen ?? false}
        onToggleFullscreen={layout?.toggleFullscreen ?? (() => {})}
        canUndo={sync.canUndo}
        canRedo={sync.canRedo}
        modo={sync.modo}
        onToggleModo={sync.toggleModo}
        onSave={
          sync.modo === 'manual'
            ? () => showToast('Cambios sincronizados')
            : undefined
        }
        views={views}
        activeView={activeView}
        onChangeView={onChangeView}
      />

      {/* Contenedor único con sangría idéntica en 100% de módulos */}
      <div className="flex-1 p-5">{children}</div>

      {/* Footer acoplado dentro de la cápsula del workspace con altura uniforme */}
      <footer className="footer mt-auto shrink-0 border-t border-line bg-ink-2/60 px-5 py-2 min-h-14 flex flex-wrap items-center justify-between gap-3 pr-5 sm:pr-16">
        <span className="text-xs font-medium text-muted">
          Mostrando {rangeStart}–{shown} de {totalCount} registros
        </span>
        {footerAction && <div className="flex items-center gap-2">{footerAction}</div>}
      </footer>
    </div>
  )
}
