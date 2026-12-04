import type { InventoryModuleKey } from './moduleRelease'

/**
 * Fuente única de verdad para slugs, rutas canónicas y helpers de URL
 * de QawayLab Inventario. Prohibido hardcodear prefijos o rutas en vistas.
 */

export const MODULE_SLUGS: Record<InventoryModuleKey, string> = {
  dashboard: '',
  products: 'productos',
  categories: 'categorias',
  movements: 'movimientos',
  sedes: 'sedes',
  clientes: 'clientes',
  catalogos: 'catalogos',
  precios: 'precios',
  precios_panel: 'precios-panel',
  paquetes: 'paquetes',
  kits: 'kits',
  cotizaciones: 'cotizaciones',
  ventas: 'ventas',
  punto_de_venta: 'punto-de-venta',
  registro_ventas: 'ventas/registro',
  pedidos_web: 'ventas/pedidos-web',
  pedidos: 'pedidos',
  compras: 'compras',
  proveedores: 'proveedores',
  ordenes_compra: 'ordenes-compra',
  compras_panel: 'compras-panel',
  promociones: 'promociones',
  liquidaciones: 'liquidaciones',
  caja: 'caja',
  gastos: 'gastos',
  contabilidad: 'contabilidad',
  reportes: 'reportes',
  config: 'config',
  config_enlaces: 'config/enlaces',
  captura: 'captura',
}

export const MODULE_LABELS: Record<InventoryModuleKey, string> = {
  dashboard: 'Resumen',
  products: 'Productos',
  categories: 'Categorías',
  movements: 'Movimientos',
  sedes: 'Sedes',
  clientes: 'Clientes',
  catalogos: 'Catálogos',
  precios: 'Precios',
  precios_panel: 'Precios (Diseño)',
  paquetes: 'Paquetes',
  kits: 'Kits',
  cotizaciones: 'Cotizaciones',
  ventas: 'Ventas',
  punto_de_venta: 'Punto de Venta',
  registro_ventas: 'Registro de Ventas',
  pedidos_web: 'Pedidos Web',
  pedidos: 'Pedidos',
  compras: 'Compras',
  proveedores: 'Proveedores',
  ordenes_compra: 'Órdenes de Compra',
  compras_panel: 'Compras (Diseño)',
  promociones: 'Campañas',
  liquidaciones: 'Liquidaciones',
  caja: 'Caja Chica',
  gastos: 'Gastos',
  contabilidad: 'Contabilidad',
  reportes: 'Reportes',
  config: 'Configuración',
  config_enlaces: 'Enlaces Compartidos',
  captura: 'Captura IA',
}

/** Rutas actuales en AppRouter mientras se completa la migración a slugs canónicos. */
export const MODULE_ROUTER_PATHS: Record<InventoryModuleKey, string> = {
  dashboard: '/',
  products: '/productos',
  categories: '/logistica/categorias',
  movements: '/logistica/movimientos',
  sedes: '/sedes',
  clientes: '/clientes',
  catalogos: '/promociones/catalogos',
  precios: '/precios',
  precios_panel: '/precios-panel',
  paquetes: '/paquetes',
  kits: '/kits',
  cotizaciones: '/cotizaciones',
  ventas: '/ventas',
  punto_de_venta: '/punto-de-venta',
  registro_ventas: '/ventas/registro',
  pedidos_web: '/ventas/pedidos-web',
  pedidos: '/pedidos',
  compras: '/compras',
  proveedores: '/compras/proveedores',
  ordenes_compra: '/compras/ordenes',
  compras_panel: '/compras-panel',
  promociones: '/promociones',
  liquidaciones: '/liquidaciones',
  caja: '/caja',
  gastos: '/gastos',
  contabilidad: '/contabilidad',
  reportes: '/reportes',
  config: '/config',
  config_enlaces: '/config/enlaces',
  captura: '/captura',
}

export function resolveBasePrefix(pathname?: string): string {
  const path =
    pathname ?? (typeof window !== 'undefined' ? window.location.pathname : '')
  if (path.startsWith('/hub/inventario')) return '/hub/inventario'
  if (path.startsWith('/inventario')) return '/inventario'
  return ''
}

export function resolveAppHref(to: string, pathname?: string): string {
  const basePrefix = resolveBasePrefix(pathname)
  if (!basePrefix) return to
  if (to === '/') return basePrefix
  return `${basePrefix}${to.startsWith('/') ? to : `/${to}`}`
}

export function buildModuleUrl(
  moduleKey: InventoryModuleKey,
  pathname?: string,
): string {
  return resolveAppHref(MODULE_ROUTER_PATHS[moduleKey], pathname)
}

export function buildElementDetailUrl(
  moduleKey: InventoryModuleKey,
  id: string,
  pathname?: string,
): string {
  const base = MODULE_ROUTER_PATHS[moduleKey]
  const path = base === '/' ? `/${id}` : `${base}/elemento/${id}`
  return resolveAppHref(path, pathname)
}

export function resolveModuleFromPath(pathname: string): InventoryModuleKey {
  const prefix = resolveBasePrefix(pathname)
  const clean = prefix ? pathname.slice(prefix.length) || '/' : pathname || '/'
  const normalized = clean.startsWith('/') ? clean : `/${clean}`
  if (normalized === '/' || normalized === '') return 'dashboard'

  // Coincidencia más larga primero para subrutas (/ventas/registro antes que /ventas)
  const sorted = (Object.entries(MODULE_ROUTER_PATHS) as [InventoryModuleKey, string][])
    .filter(([, route]) => route !== '/')
    .sort((a, b) => b[1].length - a[1].length)

  for (const [key, route] of sorted) {
    if (normalized === route || normalized.startsWith(`${route}/`)) {
      return key
    }
  }
  return 'dashboard'
}
