import { Link, useLocation } from 'react-router-dom'
import { ExternalLink, LogOut, Menu } from 'lucide-react'
import { useClinica } from '../clinica/context/ClinicaContext'
import { VERTICAL_PROFILES, resolveVerticalFromClinicType } from '../config/verticals'
import { buildVerticalHomeUrl, isHubRuntime } from '../config/routes'

interface TopbarProps {
  onOpenMobileMenu: () => void
}

export default function Topbar({ onOpenMobileMenu }: TopbarProps) {
  const { clinic, signOut, patients } = useClinica()
  const { pathname } = useLocation()
  const vertical = resolveVerticalFromClinicType(clinic?.clinic_type)
  const profile = VERTICAL_PROFILES[vertical]
  const inHub = isHubRuntime(pathname)

  return (
    <header className="h-14 border-b border-line bg-ink/95 backdrop-blur px-4 sm:px-6 flex items-center justify-between gap-3 sticky top-0 z-30">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2 -ml-2 rounded-lg text-muted-bright hover:bg-ink-3 hover:text-slate-900 transition-colors"
          aria-label="Abrir menú"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="min-w-0 flex items-center gap-2.5">
          <span className="text-sm font-bold text-slate-900 truncate">
            {clinic?.name || profile.appTitle}
          </span>
          <span className="hidden sm:inline-flex items-center rounded-full bg-accent-soft border border-accent-line px-2.5 py-0.5 text-xs font-semibold text-accent">
            {profile.label} · {patients.length} {profile.patientPlural.toLowerCase()}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <Link
          to={buildVerticalHomeUrl(profile.slug, pathname)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-ink-2 hover:bg-ink-3 px-3 py-1.5 text-xs font-semibold text-slate-900 transition-colors"
        >
          <ExternalLink className="w-3.5 h-3.5 text-muted" />
          <span className="hidden sm:inline">Ver web</span>
        </Link>
        {!inHub && (
          <button
            type="button"
            onClick={signOut}
            className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-ink-2 hover:bg-ink-3 px-3 py-1.5 text-xs font-semibold text-muted-bright hover:text-slate-900 transition-colors"
            title="Cerrar sesión"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Salir</span>
          </button>
        )}
      </div>
    </header>
  )
}
