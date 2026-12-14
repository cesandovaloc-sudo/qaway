// src/config/routes.js — Fuente única de rutas del Panel Hub.
// Prohibido escribir '/hub/...' a mano en vistas; todo pasa por aquí.

export const PANEL_SLUGS = {
  Inicio: '', Empresas: 'empresas', Usuarios: 'usuarios', Aplicaciones: 'aplicaciones',
  Planes: 'planes', Suscripciones: 'suscripciones', Pagos: 'pagos', Reportes: 'reportes',
  Soporte: 'soporte', Configuracion: 'configuracion', Todas: '',
  'Mi cuenta': 'mi-cuenta',
  Marketing: 'marketing', Automatizacion: 'automatizacion', IA: 'ia', 'Creacion de Contenido': 'creacion',
}

export const PANEL_TABS = Object.fromEntries(
  Object.entries(PANEL_SLUGS).filter(([, s]) => s).map(([t, s]) => [s, t]),
)

export const HUB_PANEL_BASE = '/hub/panel'

export function buildPanelUrl(tab) {
  const slug = PANEL_SLUGS[tab]
  return slug ? `${HUB_PANEL_BASE}/${slug}` : HUB_PANEL_BASE
}

export function resolveTabFromPath(pathname) {
  const slug = String(pathname || '').replace(HUB_PANEL_BASE, '').replace(/^\/+/, '').split('/')[0]
  return PANEL_TABS[slug] || 'Inicio'
}

// Slugs de apps del Hub para deep-links de trabajadores (fuente única).
export const WORKER_APP_ROUTES = {
  crm: '/hub/crm',
  inventario: '/hub/inventario',
  agenda: '/hub/agenda',
  blog: '/hub/blog-editor',
  proyectos: '/hub/proyectos',
  tareas: '/hub/tareas',
}

export function appWorkerRoute(slug) {
  return WORKER_APP_ROUTES[slug] || null
}


// Rutas de apps para alta de tenants (NewTenantModal).
export const TENANT_APP_ROUTES = {
  'gestor-proyectos': '/hub/gestor_proyectos',
  inventario: '/hub/inventario',
  crm: '/hub/crm',
  agenda: '/hub/agenda',
  blog: '/hub/blog-editor',
  academia: '/academy/app/admin',
}

export function tenantAppRoute(slug) {
  return TENANT_APP_ROUTES[slug] || '/hub/gestor_proyectos'
}

// Rutas auxiliares del Hub (no son tabs del panel).
export const HUB_AUX_ROUTES = {
  bienvenida: '/hub/bienvenida',
  invitar: '/hub/invitar',
  notificaciones: '/hub/notificaciones',
}

export function hubPath(slug) {
  return `/hub/${slug}`
}

export const MODULE_LABELS = {
  Inicio: 'Inicio',
  Empresas: 'Empresas',
  Usuarios: 'Usuarios',
  Aplicaciones: 'Aplicaciones',
  Planes: 'Planes y Precios',
  Suscripciones: 'Suscripciones',
  Pagos: 'Pagos',
  Reportes: 'Reportes',
  Soporte: 'Soporte',
  Configuracion: 'Configuración',
}