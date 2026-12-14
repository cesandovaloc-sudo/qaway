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
  const isVet = vertical === 'veterinary'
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
    const itemClasses = isVet
      ? active
        ? collapsed
          ? 'bg-white text-[#252c87] shadow-xs rounded-xl'
          : 'qw-vet-nav-active'
        : 'text-white/80 hover:bg-white/10 hover:text-white rounded-xl'
      : active
        ? 'bg-accent text-white shadow-xs rounded-xl'
        : 'text-muted-bright hover:bg-ink-3 hover:text-slate-900 rounded-xl'

    return (
      <Link
        key={item.slug}
        to={buildModuleUrl(item.slug, pathname)}
        onClick={onCloseMobile}
        title={collapsed ? item.label : undefined}
        className={`qw-nav-link flex items-center ${collapsed ? 'justify-center px-2' : 'gap-[11px] px-3'} py-2.5 ${isVet ? '' : 'transition-colors'} ${itemClasses}`}
      >
        <Icon className="w-[18px] h-[18px] shrink-0" strokeWidth={1.8} />
        {!collapsed && <span className="truncate">{item.label}</span>}
      </Link>
    )
  }

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/30 md:hidden"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={`qw-clinica-sidebar fixed inset-y-0 left-0 z-50 ${collapsed ? 'md:w-16' : 'md:w-64'} w-64 ${
          isVet ? 'bg-[#252c87] text-white' : 'bg-ink border-r border-line'
        } flex flex-col transition-all duration-200 md:static md:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Cabecera superior como botón único de Inicio con marca/logo del tenant */}
        <div className={`px-4 pt-5 pb-4 flex items-center ${collapsed ? 'justify-center' : 'justify-between'} gap-2`}>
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
                className="w-8 h-8 rounded-lg object-contain border border-line shrink-0 bg-white"
              />
            ) : (
              <span className={`w-8 h-8 rounded-lg flex items-center justify-center font-extrabold text-[19px] shrink-0 ${
                isVet ? 'bg-white text-[#252c87]' : 'bg-accent text-white'
              }`}>
                {clinicInitial}
              </span>
            )}
            {!collapsed && (
              <div className="min-w-0">
                <p className={`qw-brand-title truncate ${isVet ? 'text-white' : 'text-slate-900'}`}>{clinicName}</p>
                <p className={`qw-brand-sub truncate ${isVet ? 'text-white/70' : 'text-muted'}`}>{profile.label}</p>
              </div>
            )}
          </Link>
          <button
            type="button"
            onClick={onCloseMobile}
            className={`md:hidden p-1.5 rounded-lg ${isVet ? 'text-white/75 hover:text-white' : 'text-muted hover:text-slate-900'}`}
            aria-label="Cerrar menú"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Selector de Clínica Activa (cuando el usuario pertenece a 2+ clínicas/tenants) */}
        {!collapsed && availableClinics.length >= 2 && (
          <div className="px-3 pt-3 pb-1 relative" ref={clinicDropdownRef}>
            <p className={`px-1 text-xs font-bold uppercase tracking-wider mb-1.5 ${isVet ? 'text-white/60' : 'text-muted'}`}>
              Clínica activa
            </p>
            <button
              type="button"
              onClick={() => setClinicMenuOpen((v) => !v)}
              className={`w-full rounded-xl border px-3 py-2 text-left flex items-center justify-between gap-2 transition-colors ${
                isVet
                  ? 'border-white/15 bg-white/10 hover:bg-white/15 text-white'
                  : 'border-line bg-ink-2 hover:bg-ink-3'
              }`}
            >
              <div className="min-w-0">
                <p className={`text-xs font-bold truncate ${isVet ? 'text-white' : 'text-slate-900'}`}>{clinicName}</p>
                <p className={`text-xs truncate ${isVet ? 'text-white/70' : 'text-muted'}`}>{profile.label}</p>
              </div>
              <ChevronDown className={`w-4 h-4 shrink-0 transition-transform ${isVet ? 'text-white/70' : 'text-muted'} ${clinicMenuOpen ? 'rotate-180' : ''}`} />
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
        <nav className={`flex-1 ${isVet && !collapsed ? 'pl-3 pr-0' : 'px-3'} py-2 space-y-1 overflow-y-auto overflow-x-hidden`} aria-label="Navegación clínica">
          {!collapsed && (
            <p className={`px-3 pb-1 text-xs font-bold uppercase tracking-wider ${isVet ? 'text-white/55' : 'text-muted'}`}>
              Clínica
            </p>
          )}
          {CLINICA_NAV_ITEMS.map(renderItem)}
        </nav>

        {/* Configuración + Pie institucional obligatorio */}
        <div className={`${isVet && !collapsed ? 'pl-3 pr-0' : 'p-3'} py-3 border-t ${isVet ? 'border-white/10' : 'border-line'} space-y-3`}>
          {renderItem(CLINICA_SETTINGS_NAV)}
          {!collapsed && (
            <p className={`px-2 text-xs leading-snug ${isVet ? 'text-white/60' : 'text-muted'}`}>
              Sistema creado por Qaway Lab · Derechos reservados
            </p>
          )}
        </div>
      </aside>
    </>
  )
}
