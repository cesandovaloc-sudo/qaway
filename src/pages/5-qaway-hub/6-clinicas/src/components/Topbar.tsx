import { useState, useRef, useEffect, useMemo } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  Bell,
  Building2,
  Check,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
} from 'lucide-react'
import { useClinica, formatDate } from '../clinica/context/ClinicaContext'
import { VERTICAL_PROFILES, resolveVerticalFromClinicType } from '../config/verticals'
import { MODULE_LABELS } from '../config/navigation'
import {
  buildModuleUrl,
  buildPatientDetailUrl,
  buildVerticalHomeUrl,
  isHubRuntime,
  resolveModuleFromPath,
} from '../config/routes'

interface TopbarProps {
  onOpenMobileMenu: () => void
  sidebarCollapsed?: boolean
  onToggleCollapse?: () => void
}

export default function Topbar({ onOpenMobileMenu, sidebarCollapsed = false, onToggleCollapse }: TopbarProps) {
  const {
    clinic,
    availableClinics,
    switchClinic,
    membership,
    session,
    signOut,
    upcomingVaccines,
    reminders,
  } = useClinica()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const vertical = resolveVerticalFromClinicType(clinic?.clinic_type)
  const profile = VERTICAL_PROFILES[vertical]
  const activeSlug = resolveModuleFromPath(pathname)
  const activeMeta = MODULE_LABELS[activeSlug]
  const inHub = isHubRuntime(pathname)

  const [alertsOpen, setAlertsOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const alertsRef = useRef<HTMLDivElement>(null)
  const profileRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (alertsRef.current && !alertsRef.current.contains(e.target as Node)) setAlertsOpen(false)
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) setProfileOpen(false)
    }
    document.addEventListener('mousedown', onOutside)
    return () => document.removeEventListener('mousedown', onOutside)
  }, [])

  const alerts = useMemo(
    () => [
      ...upcomingVaccines.map((v) => ({
        id: v.id,
        text: `${v.vaccine_name} · vence ${formatDate(v.next_due_date)}`,
        patientId: v.patient_id,
      })),
      ...reminders.map((r) => ({
        id: r.id,
        text: r.title,
        patientId: r.patient_id,
      })),
    ],
    [upcomingVaccines, reminders],
  )

  const userEmail = session?.user?.email || ''
  const userName =
    (typeof session?.user?.user_metadata?.full_name === 'string' && session.user.user_metadata.full_name.trim()) ||
    userEmail.split('@')[0] ||
    'Usuario'
  const initials = userName
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p.charAt(0).toUpperCase())
    .join('') || 'U'
  const roleLabel =
    membership?.role === 'admin'
      ? 'Admin plataforma'
      : membership?.role === 'doctor'
        ? 'Médico / Especialista'
        : 'Personal clínico'

  return (
    <header className="h-14 border-b border-line bg-ink/95 backdrop-blur px-4 sm:px-6 flex items-center justify-between gap-3 sticky top-0 z-30">
      {/* Izquierda: colapsar sidebar + breadcrumb */}
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="md:hidden p-2 -ml-2 rounded-lg text-muted-bright hover:bg-ink-3 hover:text-slate-900 transition-colors"
          aria-label="Abrir menú"
        >
          <Menu className="w-5 h-5" />
        </button>

        {onToggleCollapse && (
          <button
            type="button"
            onClick={onToggleCollapse}
            className="hidden md:inline-flex p-1.5 rounded-lg text-muted-bright hover:bg-ink-3 hover:text-slate-900 transition-colors"
            title={sidebarCollapsed ? 'Expandir menú lateral' : 'Colapsar menú lateral'}
          >
            {sidebarCollapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          </button>
        )}

        <nav className="flex items-center gap-1.5 text-xs min-w-0" aria-label="Ruta actual">
          <span className="font-semibold text-muted truncate max-w-[140px] sm:max-w-[220px]">
            {clinic?.name || profile.appTitle}
          </span>
          <ChevronRight className="w-3.5 h-3.5 text-muted shrink-0" />
          <span className="font-bold text-slate-900 truncate">{activeMeta.title}</span>
        </nav>
      </div>

      {/* Derecha: campana de alertas + perfil de usuario */}
      <div className="flex items-center gap-2 shrink-0">
        {/* Alertas */}
        <div className="relative" ref={alertsRef}>
          <button
            type="button"
            onClick={() => setAlertsOpen((v) => !v)}
            className="relative p-2 rounded-xl border border-line bg-ink-2 hover:bg-ink-3 text-muted-bright hover:text-slate-900 transition-colors"
            title="Alertas clínicas y recordatorios"
            aria-label="Alertas clínicas"
          >
            <Bell className="w-4 h-4" />
            {alerts.length > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-accent text-white text-xs font-bold flex items-center justify-center leading-none">
                {alerts.length > 9 ? '9+' : alerts.length}
              </span>
            )}
          </button>

          {alertsOpen && (
            <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-line bg-ink shadow-xl p-3 z-50">
              <div className="flex items-center justify-between mb-2 px-1">
                <p className="text-xs font-bold text-slate-900">Alertas pendientes ({alerts.length})</p>
                <Link
                  to={buildModuleUrl('recordatorios', pathname)}
                  onClick={() => setAlertsOpen(false)}
                  className="text-xs font-semibold text-accent hover:underline"
                >
                  Ver todas
                </Link>
              </div>
              {alerts.length === 0 ? (
                <p className="text-xs text-muted py-4 text-center">Sin alertas próximas.</p>
              ) : (
                <div className="space-y-1.5 max-h-64 overflow-y-auto">
                  {alerts.slice(0, 5).map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => {
                        setAlertsOpen(false)
                        navigate(buildPatientDetailUrl(a.patientId, pathname))
                      }}
                      className="w-full text-left rounded-xl bg-ink-2 hover:bg-ink-3 border border-line px-3 py-2 text-xs text-slate-700 transition-colors"
                    >
                      {a.text}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Menú de Perfil de Usuario */}
        <div className="relative" ref={profileRef}>
          <button
            type="button"
            onClick={() => setProfileOpen((v) => !v)}
            className="flex items-center gap-2.5 rounded-xl border border-line bg-ink-2 hover:bg-ink-3 pl-1.5 pr-2.5 py-1 transition-colors"
          >
            <span className="w-7 h-7 rounded-full bg-accent-soft border border-accent-line text-accent text-xs font-extrabold flex items-center justify-center shrink-0">
              {initials}
            </span>
            <div className="hidden sm:block text-left leading-tight">
              <p className="text-xs font-bold text-slate-900 max-w-[120px] truncate">{userName}</p>
              <p className="text-xs text-muted max-w-[120px] truncate">{roleLabel}</p>
            </div>
            <ChevronDown className={`w-3.5 h-3.5 text-muted transition-transform ${profileOpen ? 'rotate-180' : ''}`} />
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-64 rounded-2xl border border-line bg-ink shadow-xl p-2 z-50 space-y-1">
              <div className="px-2.5 py-2 border-b border-line mb-1">
                <p className="text-xs font-bold text-slate-900 truncate">{userName}</p>
                {userEmail && <p className="text-xs text-muted truncate">{userEmail}</p>}
              </div>

              {availableClinics.length >= 2 && (
                <div className="py-1 border-b border-line mb-1">
                  <p className="px-2.5 py-1 text-xs font-bold text-muted uppercase tracking-wider">Cambiar clínica</p>
                  {availableClinics.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        switchClinic(c.id)
                        setProfileOpen(false)
                      }}
                      className="w-full flex items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-ink-3 transition-colors"
                    >
                      <span className="inline-flex items-center gap-2 truncate">
                        <Building2 className="w-3.5 h-3.5 text-muted shrink-0" />
                        <span className="truncate">{c.name}</span>
                      </span>
                      {c.id === clinic?.id && <Check className="w-3.5 h-3.5 text-accent shrink-0" />}
                    </button>
                  ))}
                </div>
              )}

              <Link
                to={buildModuleUrl('configuracion', pathname)}
                onClick={() => setProfileOpen(false)}
                className="qw-btn w-full flex items-center gap-2 rounded-xl px-2.5 py-2 text-slate-700 hover:bg-ink-3 transition-colors"
              >
                <Settings className="w-4 h-4 text-muted" />
                Configuración
              </Link>

              <Link
                to={buildVerticalHomeUrl(profile.slug, pathname)}
                onClick={() => setProfileOpen(false)}
                className="qw-btn w-full flex items-center gap-2 rounded-xl px-2.5 py-2 text-slate-700 hover:bg-ink-3 transition-colors"
              >
                <ExternalLink className="w-4 h-4 text-muted" />
                Ver web pública
              </Link>

              {!inHub && (
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false)
                    signOut()
                  }}
                  className="qw-btn w-full flex items-center gap-2 rounded-xl px-2.5 py-2 text-danger hover:bg-danger/10 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  Cerrar sesión
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
