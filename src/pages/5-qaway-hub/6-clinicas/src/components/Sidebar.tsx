import { useState, useRef, useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { LayoutDashboard, Users, Syringe, BellRing, Calendar, Receipt, Settings, X, ChevronDown, Check } from 'lucide-react'
import { CLINICA_NAV_ITEMS, CLINICA_SETTINGS_NAV, type NavItemConfig } from '../config/navigation'
import { buildModuleUrl, resolveModuleFromPath } from '../config/routes'
import { VERTICAL_PROFILES, resolveVerticalFromClinicType } from '../config/verticals'
import { useClinica } from '../clinica/context/ClinicaContext'

const ICON_MAP = {
  LayoutDashboard,
  Users,
  Syringe,
  BellRing,
  Calendar,
  Receipt,
  Settings,
} as const

interface SidebarProps {
  mobileOpen: boolean
  onCloseMobile: () => void
  collapsed?: boolean
}

export default function Sidebar({ mobileOpen, onCloseMobile, collapsed = false }: SidebarProps) {
  const { clinic, availableClinics, switchClinic } = useClinica()
  const { pathname } = useLocation()
  const activeSlug = resolveModuleFromPath(pathname)
  const vertical = resolveVerticalFromClinicType(clinic?.clinic_type)
  const profile = VERTICAL_PROFILES[vertical]
  const [clinicMenuOpen, setClinicMenuOpen] = useState(false)
  const clinicDropdownRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (clinicDropdownRef.current && !clinicDropdownRef.current.contains(e.target as Node)) {
        setClinicMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', onOutside)
    return () => document.removeEventListener('mousedown', onOutside)
  }, [])

  const clinicName = String(clinic?.name || '').trim() || 'qaway'
  const logoUrl = typeof clinic?.branding?.logo_url === 'string' ? clinic.branding.logo_url : ''
  const clinicInitial = clinicName.charAt(0).toUpperCase() || 'Q'

  const renderItem = (item: NavItemConfig) => {
    const Icon = ICON_MAP[item.iconName]
    const active = activeSlug === item.slug
    return (
      <Link
        key={item.slug}
        to={buildModuleUrl(item.slug, pathname)}
        onClick={onCloseMobile}
        title={collapsed ? item.label : undefined}
        className={`qw-btn flex items-center ${collapsed ? 'justify-center px-2' : 'gap-3 px-3.5'} rounded-xl py-2.5 transition-colors ${
          active
            ? 'bg-accent text-white shadow-xs'
            : 'text-muted-bright hover:bg-ink-3 hover:text-slate-900'
        }`}
      >
        <Icon className="w-4 h-4 shrink-0" />
        {!collapsed && <span className="truncate">{item.label}</span>}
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
        className={`fixed inset-y-0 left-0 z-50 ${collapsed ? 'lg:w-[72px]' : 'lg:w-64'} w-64 bg-ink border-r border-line flex flex-col transition-all duration-200 lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Cabecera superior como botón único de Inicio con marca/logo del tenant */}
        <div className={`p-3.5 border-b border-line flex items-center ${collapsed ? 'justify-center' : 'justify-between'} gap-2`}>
          <Link
            to={buildModuleUrl('resumen', pathname)}
            onClick={onCloseMobile}
            className="flex items-center gap-2.5 min-w-0 hover:opacity-80 transition-opacity"
            title="Ir al inicio del panel"
          >
            {logoUrl ? (
              <img
                src={logoUrl}
                alt={clinicName}
                className="w-9 h-9 rounded-xl object-cover border border-line shrink-0 bg-white"
              />
            ) : (
              <span className="w-9 h-9 rounded-xl bg-accent text-white flex items-center justify-center font-black text-sm shrink-0">
                {clinicInitial}
              </span>
            )}
            {!collapsed && (
              <div className="min-w-0">
                <p className="text-sm font-extrabold text-slate-900 truncate leading-tight">{clinicName}</p>
                <p className="text-xs text-muted truncate">{profile.label}</p>
              </div>
            )}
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

        {/* Selector de Clínica Activa (cuando el usuario pertenece a 2+ clínicas/tenants) */}
        {!collapsed && availableClinics.length >= 2 && (
          <div className="px-3 pt-3 pb-1 relative" ref={clinicDropdownRef}>
            <p className="px-1 text-xs font-bold uppercase tracking-wider text-muted mb-1.5">
              Clínica activa
            </p>
            <button
              type="button"
              onClick={() => setClinicMenuOpen((v) => !v)}
              className="w-full rounded-xl border border-line bg-ink-2 hover:bg-ink-3 px-3 py-2 text-left flex items-center justify-between gap-2 transition-colors"
            >
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-900 truncate">{clinicName}</p>
                <p className="text-xs text-muted truncate">{profile.label}</p>
              </div>
              <ChevronDown className={`w-4 h-4 text-muted shrink-0 transition-transform ${clinicMenuOpen ? 'rotate-180' : ''}`} />
            </button>
            {clinicMenuOpen && (
              <div className="absolute left-3 right-3 mt-1 z-50 rounded-xl border border-line bg-ink shadow-lg p-1.5 space-y-0.5 max-h-56 overflow-y-auto">
                {availableClinics.map((c) => {
                  const isCurrent = c.id === clinic?.id
                  const cLabel = c.clinic_type === 'human' ? 'Clínica de Salud' : 'Clínica Veterinaria'
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        switchClinic(c.id)
                        setClinicMenuOpen(false)
                      }}
                      className={`w-full rounded-lg px-2.5 py-2 text-left flex items-center justify-between gap-2 transition-colors ${
                        isCurrent ? 'bg-accent-soft text-accent' : 'hover:bg-ink-3 text-slate-900'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold truncate">{c.name}</p>
                        <p className="text-xs text-muted truncate">{cLabel}</p>
                      </div>
                      {isCurrent && <Check className="w-3.5 h-3.5 text-accent shrink-0" />}
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        )}

        {/* Navegación principal */}
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto" aria-label="Navegación clínica">
          {CLINICA_NAV_ITEMS.map(renderItem)}
        </nav>

        {/* Configuración + Pie institucional obligatorio */}
        <div className="p-3 border-t border-line space-y-3">
          {renderItem(CLINICA_SETTINGS_NAV)}
          {!collapsed && (
            <p className="px-2 text-xs text-muted leading-snug">
              Sistema creado por Qaway Lab · Derechos reservados
            </p>
          )}
        </div>
      </aside>
    </>
  )
}
