/**
 * Rutas canónicas y navegación del módulo Web v2 (14-web-v2).
 * Fuente única de verdad para NavbarV2 y enlaces internos.
 */
export const V2_ROUTES = {
  hub: '/v2/hub',
  hubGp: '/v2/hub-gp',
  proyectos: '/v2/proyectos',
  inventario: '/v2/landings/inventario',
  desarrolloWeb: '/v2/landings/desarrollo-web',
  gestorProyectos: '/v2/landings/gestor-proyectos',
}

export const V2_NAV_LINKS = [
  { key: 'hub', label: 'Qaway Hub', path: V2_ROUTES.hub, items: [] },
  { key: 'proyectos', label: 'Proyectos', path: V2_ROUTES.proyectos, items: [] },
  { key: 'inventario', label: 'Inventario', path: V2_ROUTES.inventario, items: [] },
  { key: 'desarrollo-web', label: 'Desarrollo Web', path: V2_ROUTES.desarrolloWeb, items: [] },
]
