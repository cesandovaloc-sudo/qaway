import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard,
  Package,
  FolderTree,
  ArrowLeftRight,
  Tag,
  Tags,
  Gift,
  Zap,
  FileText,
  Users,
  ClipboardList,
  Settings,
  ShoppingCart,
  Globe,
  Layers,
  Receipt,
  Building2,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { useAuth } from '@/context/AuthContext'
import { useTenant } from '@/context/TenantContext'
import { isInventoryModuleReleased } from '@/config/moduleRelease'
import {
  SIDEBAR_ATTRIBUTION_TEXT,
  SIDEBAR_NAV_ITEMS,
  type NavIconKey,
} from '@/config/navigation'
import { MODULE_ROUTER_PATHS, resolveAppHref } from '@/config/routes'

const ICON_MAP: Record<NavIconKey, React.ReactNode> = {
  dashboard: <LayoutDashboard size={18} />,
  products: <Package size={18} />,
  categories: <FolderTree size={18} />,
  movements: <ArrowLeftRight size={18} />,
  sedes: <Building2 size={18} />,
  clientes: <Users size={18} />,
  catalogos: <FileText size={18} />,
  precios: <Tag size={18} />,
  listas: <Tags size={18} />,
  panel: <Layers size={18} />,
  paquetes: <Gift size={18} />,
  kits: <Layers size={18} />,
  cotizaciones: <ClipboardList size={18} />,
  ventas: <Receipt size={18} />,
  pos: <ShoppingCart size={18} />,
  registro_ventas: <FileText size={18} />,
  pedidos_web: <Globe size={18} />,
  pedidos: <Package size={18} />,
  compras: <ShoppingCart size={18} />,
  proveedores: <Users size={18} />,
  ordenes_compra: <ClipboardList size={18} />,
  promociones: <Zap size={18} />,
  liquidaciones: <Receipt size={18} />,
  finanzas: <Tag size={18} />,
  reportes: <FileText size={18} />,
}

// Uniformización Hub: el colapso se gobierna desde el topbar (AppLayout pasa
// la prop). El estado interno queda como respaldo si se usa sin prop.
export default function Sidebar({ collapsed: collapsedProp }: { collapsed?: boolean }) {
  const [internalCollapsed] = useState(false)
  const collapsed = collapsedProp ?? internalCollapsed
  const { profile } = useAuth()
  const { activeTenant } = useTenant()
  const isPlatformAdmin = Boolean(
    profile?.is_platform_admin === true ||
      (profile?.role === 'admin' && !profile?.tenant_id),
  )

  const visibleNavItems = useMemo(() => {
    const released = SIDEBAR_NAV_ITEMS.filter((item) =>
      isInventoryModuleReleased(item.moduleKey, { isPlatformAdmin, tenant: activeTenant }),
    )
    let lastSection: string | undefined
    return released.map((item) => {
      const section = item.section && item.section !== lastSection ? item.section : undefined
      if (item.section) lastSection = item.section
      return { ...item, section }
    })
  }, [isPlatformAdmin, activeTenant])

  const showConfig = isInventoryModuleReleased('config', { isPlatformAdmin, tenant: activeTenant })

  return (
    <aside
      className={`hub-chrome fixed left-0 top-0 bottom-0 z-40 flex flex-col bg-[var(--hub-bg)] border-r border-[var(--hub-border)] transition-all duration-300 ${
        collapsed ? 'w-[72px] overflow-visible' : 'w-64 overflow-hidden'
      } [scrollbar-width:none] [&::-webkit-scrollbar]:hidden`}
    >
      {/* Cabecera superior clicable como botón único de Inicio */}
      <NavLink
        to={resolveAppHref(MODULE_ROUTER_PATHS.dashboard)}
        end
        title="Ir al inicio"
        className="flex items-center gap-3 px-4 h-[72px] shrink-0 border-b border-[var(--hub-border)] hover:bg-[var(--hub-chip)] transition-colors"
      >
        <div
          className="w-[30px] h-[30px] flex-shrink-0 relative"
          style={{
            background: 'linear-gradient(135deg, #3b82f6, #0066ff)',
            clipPath: 'polygon(50% 0, 100% 25%, 100% 75%, 50% 100%, 0 75%, 0 25%)',
          }}
        >
          <div
            className="absolute inset-[8px]"
            style={{
              background: 'var(--hub-bg)',
              clipPath: 'polygon(50% 0, 100% 25%, 100% 75%, 50% 100%, 0 75%, 0 25%)',
            }}
          />
        </div>
        {!collapsed && (
          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-1.5 leading-none">
              <span className="text-[20px] font-bold tracking-[-0.7px] text-[var(--hub-text)]">
                Inventario
              </span>
              <span
                className="text-[11.5px] font-semibold rounded-[6px] px-[7px] py-[3px] leading-none"
                style={{
                  backgroundColor: '#eff6ff',
                  color: '#0066ff',
                }}
              >
                Hub
              </span>
            </div>
            <span className="text-[11.5px] text-[var(--hub-dim)] mt-[3px] leading-none whitespace-nowrap">
              Gestión de inventario y ventas
            </span>
          </div>
        )}
      </NavLink>

      {/* Nav */}
      <nav className="flex-1 min-h-0 overflow-y-auto py-4 px-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {visibleNavItems.map((item) => (
          <div key={item.to} className="relative group">
            {item.section &&
              (collapsed ? (
                <div className="my-2.5 mx-auto w-7 h-[1px] bg-[var(--hub-border)]" />
              ) : (
                <div className="px-3 pt-4 pb-1.5 text-[11.5px] font-semibold uppercase tracking-wider text-[var(--hub-dim)]">
                  {item.section}
                </div>
              ))}
            <NavLink
              to={resolveAppHref(item.to)}
              end={item.end ?? false}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-[var(--hub-nav-active-bg,var(--hub-hover))] text-[var(--hub-nav-active-text,var(--hub-text))] [&_svg]:text-[var(--hub-nav-active-icon,var(--color-brand))] font-semibold'
                    : 'text-[var(--hub-text-soft)] hover:text-[var(--hub-text)] hover:bg-[var(--hub-chip)]'
                } ${collapsed ? 'justify-center' : ''}`
              }
            >
              <span className="flex-shrink-0">{ICON_MAP[item.iconKey]}</span>
              {!collapsed && <span>{item.label}</span>}
            </NavLink>

            {collapsed && (
              <div className="pointer-events-none absolute left-full top-1/2 -translate-y-1/2 ml-2.5 hidden group-hover:flex items-center z-50">
                <div
                  className="text-xs font-semibold px-2.5 py-1.5 rounded-lg whitespace-nowrap tracking-tight"
                  style={{
                    backgroundColor: 'var(--hub-surface, #ffffff)',
                    color: 'var(--hub-text, #0f172a)',
                    border: '1px solid var(--hub-border, #e2e8f0)',
                    boxShadow: '0 4px 14px rgba(0, 0, 0, 0.08)',
                  }}
                >
                  {item.label}
                </div>
              </div>
            )}
          </div>
        ))}
      </nav>

      {/* Settings + Atribución oficial Qaway Lab */}
      {showConfig && (
        <div className="p-3 border-t border-[var(--hub-border)]">
          <div className="relative group">
            <NavLink
              to={resolveAppHref(MODULE_ROUTER_PATHS.config)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-[var(--hub-nav-active-bg,var(--hub-hover))] text-[var(--hub-nav-active-text,var(--hub-text))] [&_svg]:text-[var(--hub-nav-active-icon,var(--color-brand))] font-semibold'
                    : 'text-[var(--hub-text-soft)] hover:text-[var(--hub-text)] hover:bg-[var(--hub-chip)]'
                } ${collapsed ? 'justify-center' : ''}`
              }
            >
              <span className="flex-shrink-0">
                <Settings size={18} />
              </span>
              {!collapsed && <span>Configuración</span>}
            </NavLink>
            {collapsed && (
              <div className="pointer-events-none absolute left-full top-1/2 -translate-y-1/2 ml-2.5 hidden group-hover:flex items-center z-50">
                <div
                  className="text-xs font-semibold px-2.5 py-1.5 rounded-lg whitespace-nowrap tracking-tight"
                  style={{
                    backgroundColor: 'var(--hub-surface, #ffffff)',
                    color: 'var(--hub-text, #0f172a)',
                    border: '1px solid var(--hub-border, #e2e8f0)',
                    boxShadow: '0 4px 14px rgba(0, 0, 0, 0.08)',
                  }}
                >
                  Configuración
                </div>
              </div>
            )}
          </div>

          {!collapsed && (
            <p className="px-3 pt-2 text-[11.5px] leading-snug text-[var(--hub-dim)]">
              {SIDEBAR_ATTRIBUTION_TEXT}
            </p>
          )}
        </div>
      )}
    </aside>
  )
}
