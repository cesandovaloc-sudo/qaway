import { Link, useLocation } from 'react-router-dom'
import { LayoutDashboard, Users, Syringe, BellRing, Settings, X } from 'lucide-react'
import { CLINICA_NAV_ITEMS, CLINICA_SETTINGS_NAV, type NavItemConfig } from '../config/navigation'
import { buildModuleUrl, resolveModuleFromPath } from '../config/routes'
import { VERTICAL_PROFILES, resolveVerticalFromClinicType } from '../config/verticals'
import { useClinica } from '../clinica/context/ClinicaContext'

const ICON_MAP = {
  LayoutDashboard,
  Users,
  Syringe,
  BellRing,
  Settings,
} as const

interface SidebarProps {
  mobileOpen: boolean
  onCloseMobile: () => void
}

export default function Sidebar({ mobileOpen, onCloseMobile }: SidebarProps) {
  const { clinic } = useClinica()
  const { pathname } = useLocation()
  const activeSlug = resolveModuleFromPath(pathname)
  const vertical = resolveVerticalFromClinicType(clinic?.clinic_type)
  const profile = VERTICAL_PROFILES[vertical]

  const renderItem = (item: NavItemConfig) => {
    const Icon = ICON_MAP[item.iconName]
    const active = activeSlug === item.slug
    return (
      <Link
        key={item.slug}
        to={buildModuleUrl(item.slug, pathname)}
        onClick={onCloseMobile}
        className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-xs font-semibold transition-colors ${
          active
            ? 'bg-accent text-white shadow-xs'
            : 'text-muted-bright hover:bg-ink-3 hover:text-slate-900'
        }`}
      >
        <Icon className="w-4 h-4 shrink-0" />
        <span className="truncate">{item.label}</span>
      </Link>
    )
  }

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-xs lg:hidden"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-ink border-r border-line flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Cabecera superior como botón único de Inicio */}
        <div className="p-4 border-b border-line flex items-center justify-between gap-2">
          <Link
            to={buildModuleUrl('resumen', pathname)}
            onClick={onCloseMobile}
            className="flex items-center gap-2.5 min-w-0 hover:opacity-80 transition-opacity"
            title="Ir al inicio del panel"
          >
            <span className="w-9 h-9 rounded-xl bg-accent text-white flex items-center justify-center font-black text-sm shrink-0">
              {clinic?.name?.charAt(0)?.toUpperCase() || 'Q'}
            </span>
            <div className="min-w-0">
              <p className="text-xs font-bold text-slate-900 truncate">{profile.appTitle}</p>
              <p className="text-xs text-muted truncate">{profile.label}</p>
            </div>
          </Link>
          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden p-1.5 text-muted hover:text-slate-900 rounded-lg"
            aria-label="Cerrar menú"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navegación principal */}
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto" aria-label="Navegación clínica">
          {CLINICA_NAV_ITEMS.map(renderItem)}
        </nav>

        {/* Configuración + Pie institucional obligatorio */}
        <div className="p-3 border-t border-line space-y-3">
          {renderItem(CLINICA_SETTINGS_NAV)}
          <p className="px-2 text-xs text-muted leading-snug">
            Sistema creado por Qaway Lab · Derechos reservados
          </p>
        </div>
      </aside>
    </>
  )
}
