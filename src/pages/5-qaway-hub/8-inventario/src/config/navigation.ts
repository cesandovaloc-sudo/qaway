import type { InventoryModuleKey } from './moduleRelease'
import { MODULE_ROUTER_PATHS } from './routes'

export type NavIconKey =
  | 'dashboard'
  | 'products'
  | 'inv_categories_c'
  | 'movements'
  | 'sedes'
  | 'clientes'
  | 'catalogos'
  | 'precios'
  | 'listas'
  | 'panel'
  | 'paquetes'
  | 'kits'
  | 'cotizaciones'
  | 'ventas'
  | 'pos'
  | 'registro_ventas'
  | 'pedidos_web'
  | 'pedidos'
  | 'compras'
  | 'proveedores'
  | 'ordenes_compra'
  | 'promociones'
  | 'liquidaciones'
  | 'finanzas'
  | 'reportes'

export interface SidebarNavItem {
  to: string
  label: string
  iconKey: NavIconKey
  section?: string
  end?: boolean
  moduleKey: InventoryModuleKey
}

/**
 * Navegación lateral oficial de QawayLab Inventario.
 * Consume las rutas centralizadas en `src/config/routes.ts`.
 */
export const SIDEBAR_NAV_ITEMS: SidebarNavItem[] = [
  { to: MODULE_ROUTER_PATHS.dashboard, label: 'Resumen', iconKey: 'dashboard', end: true, moduleKey: 'dashboard' },

  { to: MODULE_ROUTER_PATHS.products, label: 'Productos', iconKey: 'products', section: 'LOGÍSTICA', end: true, moduleKey: 'products' },
  { to: MODULE_ROUTER_PATHS.categories, label: 'Categorías', iconKey: 'inv_categories_c', moduleKey: 'inv_categories_c' },
  { to: MODULE_ROUTER_PATHS.movements, label: 'Movimientos', iconKey: 'movements', moduleKey: 'movements' },
  { to: MODULE_ROUTER_PATHS.sedes, label: 'Sedes', iconKey: 'sedes', moduleKey: 'sedes' },

  { to: MODULE_ROUTER_PATHS.clientes, label: 'Clientes', iconKey: 'clientes', section: 'COMERCIAL', moduleKey: 'clientes' },
  { to: MODULE_ROUTER_PATHS.catalogos, label: 'Catálogos', iconKey: 'catalogos', moduleKey: 'catalogos' },
  { to: MODULE_ROUTER_PATHS.precios, label: 'Precios', iconKey: 'precios', end: true, moduleKey: 'precios' },
  { to: '/precios/listas', label: 'Listas', iconKey: 'listas', end: true, moduleKey: 'precios' },
  { to: MODULE_ROUTER_PATHS.precios_panel, label: 'Precios (Diseño)', iconKey: 'panel', moduleKey: 'precios_panel' },
  { to: MODULE_ROUTER_PATHS.paquetes, label: 'Paquetes', iconKey: 'paquetes', moduleKey: 'paquetes' },
  { to: MODULE_ROUTER_PATHS.kits, label: 'Kits', iconKey: 'kits', moduleKey: 'kits' },
  { to: MODULE_ROUTER_PATHS.cotizaciones, label: 'Cotizaciones', iconKey: 'cotizaciones', moduleKey: 'cotizaciones' },

  { to: MODULE_ROUTER_PATHS.ventas, label: 'Ventas', iconKey: 'ventas', section: 'VENTAS', end: true, moduleKey: 'ventas' },
  { to: MODULE_ROUTER_PATHS.punto_de_venta, label: 'Punto de Venta', iconKey: 'pos', moduleKey: 'punto_de_venta' },
  { to: MODULE_ROUTER_PATHS.registro_ventas, label: 'Registro de Ventas', iconKey: 'registro_ventas', moduleKey: 'registro_ventas' },
  { to: MODULE_ROUTER_PATHS.pedidos_web, label: 'Pedidos Web', iconKey: 'pedidos_web', moduleKey: 'pedidos_web' },
  { to: MODULE_ROUTER_PATHS.pedidos, label: 'Pedidos', iconKey: 'pedidos', moduleKey: 'pedidos' },

  { to: MODULE_ROUTER_PATHS.compras, label: 'Compras', iconKey: 'compras', section: 'COMPRAS', end: true, moduleKey: 'compras' },
  { to: MODULE_ROUTER_PATHS.proveedores, label: 'Proveedores', iconKey: 'proveedores', moduleKey: 'proveedores' },
  { to: MODULE_ROUTER_PATHS.ordenes_compra, label: 'Órdenes de Compra', iconKey: 'ordenes_compra', moduleKey: 'ordenes_compra' },
  { to: MODULE_ROUTER_PATHS.compras_panel, label: 'Compras (Diseño)', iconKey: 'panel', moduleKey: 'compras_panel' },

  { to: MODULE_ROUTER_PATHS.promociones, label: 'Campañas', iconKey: 'promociones', section: 'PROMOCIONES', end: true, moduleKey: 'promociones' },
  { to: MODULE_ROUTER_PATHS.liquidaciones, label: 'Liquidaciones', iconKey: 'liquidaciones', moduleKey: 'liquidaciones' },

  { to: MODULE_ROUTER_PATHS.caja, label: 'Caja Chica', iconKey: 'finanzas', section: 'FINANZAS', moduleKey: 'caja' },
  { to: MODULE_ROUTER_PATHS.gastos, label: 'Gastos', iconKey: 'finanzas', moduleKey: 'gastos' },
  { to: MODULE_ROUTER_PATHS.contabilidad, label: 'Contabilidad', iconKey: 'finanzas', moduleKey: 'contabilidad' },

  { to: MODULE_ROUTER_PATHS.reportes, label: 'Reportes', iconKey: 'reportes', section: 'REPORTES', moduleKey: 'reportes' },
]

export const SIDEBAR_ATTRIBUTION_TEXT = 'Sistema creado por Qaway Lab · Derechos reservados'
