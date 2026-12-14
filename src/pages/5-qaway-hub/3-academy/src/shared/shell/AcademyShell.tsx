import React, { useState, Suspense } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import {
  ArrowLeft,
  ChevronRight,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  X,
  type LucideIcon,
} from 'lucide-react'
import GlobalSearch from '@/components/common/GlobalSearch'
import NotificationsDropdown from '@/components/common/NotificationsDropdown'
import UserMenu from '@/components/common/UserMenu'
import RouteFallback from '@/components/common/RouteFallback'
import type { Profile } from '@/lib/types'
import type { User } from '@supabase/supabase-js'

export interface AcademyNavItem {
  to: string
  label: string
  icon: LucideIcon
  separator?: boolean
  badge?: string
  renderExtra?: () => React.ReactNode
}

export interface AcademyNavSection {
  id: string
  title: string
  items: AcademyNavItem[]
  collapsible?: boolean
  defaultCollapsed?: boolean
}

interface AcademyShellProps {
  roleLabel: string
  homeTo: string
  navItems: AcademyNavItem[]
  navSections?: AcademyNavSection[]
  user: User | null
  profile: Profile | { id: string; full_name: string; role: string } | null
  signOut: () => Promise<void>
  showNotifications?: boolean
  headerExtra?: React.ReactNode
  sidebarWidget?: React.ReactNode
  bottomNavItems?: AcademyNavItem[]
  rightPanel?: React.ReactNode
  rightOffsetClass?: string
  forceCollapsed?: boolean
  onToggleCollapse?: () => void
}

export default function AcademyShell({
  roleLabel,
  homeTo,
  navItems,
  navSections,
  user,
  profile,
  signOut,
  showNotifications = false,
  headerExtra,
  sidebarWidget,
  bottomNavItems = [],
  rightPanel,
  rightOffsetClass = '',
  forceCollapsed = false,
  onToggleCollapse,
}: AcademyShellProps) {
  const location = useLocation()
  const [manualCollapsed, setManualCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [collapsedSections, setCollapsedSections] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {}
    navSections?.forEach((sec) => {
      if (sec.defaultCollapsed) init[sec.id] = true
    })
    return init
  })

  const isCollapsed = forceCollapsed || manualCollapsed

  const handleToggleCollapse = () => {
    if (onToggleCollapse) {
      onToggleCollapse()
    } else {
      setManualCollapsed((prev) => !prev)
    }
  }

  // Las rutas raíz de cada portal (/panel, /docente, /admin) solo coinciden de
  // forma exacta para no capturar subrutas hermanas en el breadcrumb/footer.
  const ROOT_PATHS = ['/academy/app/panel', '/academy/app/docente', '/academy/app/admin']
  const isItemActive = (item: AcademyNavItem) => {
    if (location.pathname === item.to) return true
    if (ROOT_PATHS.includes(item.to)) return false
    if (item.to !== homeTo && location.pathname.startsWith(item.to + '/')) return true
    return false
  }

  const sectionItems = navSections ? navSections.flatMap((s) => s.items) : navItems
  const allNavItems = [...sectionItems, ...bottomNavItems]
  const activeItem = allNavItems.find((item) => isItemActive(item)) || sectionItems[0] || navItems[0]
  const activeLabel = activeItem?.label || roleLabel

  const toggleSection = (id: string) => {
    setCollapsedSections((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  const sidebarContent = (isMobileDrawer: boolean) => {
    const collapsed = !isMobileDrawer && isCollapsed
    return (
      <>
        {/* Cabecera superior clicable como botón único de Inicio (estilo GP: Q + qaway + ACADEMY) */}
        <div className="relative flex items-center">
          <Link
            to={homeTo}
            onClick={() => setMobileOpen(false)}
            className={`acad-brand-btn flex-1 min-w-0 ${collapsed ? 'justify-center px-0' : ''}`}
            title="Ir al inicio"
          >
            <div className="acad-brand-mark">Q</div>
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <b className="block text-[18px] font-extrabold leading-tight tracking-tight text-white truncate">
                  qaway
                </b>
                <small className="block text-[11.5px] font-semibold tracking-wider text-[#8f9fb2] uppercase truncate">
                  ACADEMY · {roleLabel}
                </small>
              </div>
            )}
          </Link>
          {isMobileDrawer && (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="mr-3 flex h-8 w-8 items-center justify-center rounded-md text-[#8f9fb2] hover:bg-white/10 hover:text-white"
              aria-label="Cerrar menú"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {!collapsed && !navSections && <div className="acad-side-label">MÓDULOS</div>}

        {/* Navegación principal */}
        <nav className="flex-1 overflow-y-auto overflow-x-hidden px-3 py-1 space-y-1">
          {navSections ? (
            <div className="space-y-3">
              {navSections.map((section, secIdx) => {
                const isSecCollapsed = Boolean(collapsedSections[section.id])
                const hasActiveChild = section.items.some((it) => isItemActive(it))
                const showItems = collapsed || !section.collapsible || !isSecCollapsed || hasActiveChild
                return (
                  <div
                    key={section.id}
                    className={secIdx > 0 ? 'pt-2.5 border-t border-white/10' : ''}
                  >
                    {!collapsed && (
                      section.collapsible ? (
                        <button
                          type="button"
                          onClick={() => toggleSection(section.id)}
                          className="acad-side-label flex w-full items-center justify-between !px-2 !py-1.5 hover:text-white transition-colors cursor-pointer"
                        >
                          <span>{section.title}</span>
                          <ChevronRight
                            className={`h-3.5 w-3.5 transition-transform ${
                              showItems ? 'rotate-90' : ''
                            }`}
                          />
                        </button>
                      ) : (
                        <div className="acad-side-label !px-2 !pt-1 !pb-1.5">{section.title}</div>
                      )
                    )}
                    {showItems && (
                      <div className="space-y-1">
                        {section.items.map((item) => {
                          const Icon = item.icon
                          const active = isItemActive(item)
                          return (
                            <div key={item.to}>
                              <Link
                                to={item.to}
                                onClick={() => setMobileOpen(false)}
                                title={collapsed ? item.label : undefined}
                                className={`acad-side-link ${active ? 'active' : ''} ${
                                  collapsed ? 'justify-center px-0' : ''
                                }`}
                              >
                                <Icon className="h-4 w-4 shrink-0" strokeWidth={2} />
                                {!collapsed && <span className="flex-1 truncate">{item.label}</span>}
                                {!collapsed && item.badge && (
                                  <span className="rounded px-1.5 py-0.5 text-xs font-semibold bg-white/15 text-white">
                                    {item.badge}
                                  </span>
                                )}
                              </Link>
                              {!collapsed && item.renderExtra?.()}
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          ) : (
            navItems.map((item, idx) => {
              const Icon = item.icon
              const active = isItemActive(item)
              return (
                <div
                  key={item.to}
                  className={item.separator && idx > 0 ? 'mt-2.5 pt-2.5 border-t border-white/10' : ''}
                >
                  <Link
                    to={item.to}
                    onClick={() => setMobileOpen(false)}
                    title={collapsed ? item.label : undefined}
                    className={`acad-side-link ${active ? 'active' : ''} ${
                      collapsed ? 'justify-center px-0' : ''
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" strokeWidth={2} />
                    {!collapsed && <span className="flex-1 truncate">{item.label}</span>}
                    {!collapsed && item.badge && (
                      <span className="rounded px-1.5 py-0.5 text-xs font-semibold bg-white/15 text-white">
                        {item.badge}
                      </span>
                    )}
                  </Link>
                  {!collapsed && item.renderExtra?.()}
                </div>
              )
            })
          )}

          {!collapsed && sidebarWidget && (
            <div className="pt-4">
              {sidebarWidget}
            </div>
          )}
        </nav>

        {/* Ítems inferiores junto al pie del Sidebar (separados de Mi progreso) */}
        {bottomNavItems.length > 0 && (
          <div className="px-3 pb-2 space-y-1">
            {bottomNavItems.map((item) => {
              const Icon = item.icon
              const active = isItemActive(item)
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  title={collapsed ? item.label : undefined}
                  className={`acad-side-link ${active ? 'active' : ''} ${
                    collapsed ? 'justify-center px-0' : ''
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" strokeWidth={2} />
                  {!collapsed && <span className="flex-1 truncate">{item.label}</span>}
                </Link>
              )
            })}
          </div>
        )}

        {/* Pie obligatorio del Sidebar (estilo GP oscuro) */}
        <div className="border-t border-white/10 p-3 space-y-2">
          <Link
            to="/academy/app/cursos"
            onClick={() => setMobileOpen(false)}
            title={collapsed ? 'Volver al catálogo' : undefined}
            className={`acad-side-link ${collapsed ? 'justify-center px-0' : ''}`}
          >
            <ArrowLeft className="h-4 w-4 shrink-0" />
            {!collapsed && <span>Volver a Cursos</span>}
          </Link>
          {!collapsed && (
            <p className="px-2.5 text-[11.5px] leading-snug text-[#8f9fb2]">
              Sistema creado por Qaway Lab · Derechos reservados
            </p>
          )}
        </div>
      </>
    )
  }

  return (
    <div className="acad-shell">
      {/* Drawer móvil (< 768px) */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 bg-surface-900/50 md:hidden"
          onClick={() => setMobileOpen(false)}
        >
          <aside
            className="acad-sidebar w-[260px]"
            onClick={(e) => e.stopPropagation()}
          >
            {sidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Sidebar escritorio (>= 768px) */}
      <aside className={`acad-sidebar hidden md:flex ${isCollapsed ? 'w-[64px]' : 'w-[238px]'}`}>
        {sidebarContent(false)}
      </aside>

      {/* Contenedor principal */}
      <div
        className={`flex flex-1 flex-col min-w-0 transition-all duration-200 ${
          isCollapsed ? 'md:ml-[64px]' : 'md:ml-[238px]'
        } ${rightOffsetClass}`}
      >
        {/* Topbar único */}
        <header className="acad-topbar">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="flex md:hidden h-9 w-9 items-center justify-center rounded-lg border border-surface-200 bg-white text-surface-600 hover:bg-surface-100"
              aria-label="Abrir menú"
            >
              <Menu className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleToggleCollapse}
              className="hidden md:flex h-9 w-9 items-center justify-center rounded-lg border border-surface-200 bg-white text-surface-600 transition-colors hover:bg-surface-100 hover:text-surface-900"
              title={isCollapsed ? 'Expandir barra lateral' : 'Colapsar barra lateral'}
            >
              {isCollapsed ? (
                <PanelLeftOpen className="h-4 w-4" />
              ) : (
                <PanelLeftClose className="h-4 w-4" />
              )}
            </button>

            {headerExtra}

            <nav className="flex items-center gap-1.5 text-[13px] min-w-0" aria-label="Breadcrumb">
              <Link
                to={homeTo}
                className="font-medium text-surface-500 hover:text-surface-900 transition-colors truncate hidden sm:inline"
              >
                Qaway Academy
              </Link>
              <ChevronRight className="h-3.5 w-3.5 text-surface-400 shrink-0 hidden sm:inline" />
              <span className="font-bold text-surface-900 truncate">{activeLabel}</span>
            </nav>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <GlobalSearch />
            {showNotifications && <NotificationsDropdown />}
            <div className="hidden sm:block h-5 w-px bg-surface-200" />
            <UserMenu user={user} profile={profile} signOut={signOut} />
          </div>
        </header>

        {/* Workspace único en cápsula blanca + footer acoplado */}
        <div className="acad-workspace-wrap">
          <div className="acad-workspace-card">
            <main className="acad-workspace-body">
              <Suspense fallback={<RouteFallback />}>
                <Outlet />
              </Suspense>
            </main>

            <footer className="footer">
              <span>
                Qaway Academy · <strong className="font-semibold text-surface-700">{activeLabel}</strong>
              </span>
              <div className="flex items-center gap-4">
                <Link to="/academy/app/panel/explorar" className="font-medium text-primary-600 hover:underline">
                  Catálogo de cursos
                </Link>
              </div>
            </footer>
          </div>
        </div>
      </div>

      {rightPanel}
    </div>
  )
}
