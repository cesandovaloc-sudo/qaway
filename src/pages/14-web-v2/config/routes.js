/**
 * Rutas canónicas y navegación del módulo Web v2 (14-web-v2).
 * Fuente única de verdad para NavbarV2 y enlaces internos.
 */
export const V2_ROUTES = {
  // La home ya es canonica: la web azul vive en "/" desde 2026-12-10.
  home: '/',
  // Migrada a ruta canonica el 2026-12-10: la portada azul vive en "/hub".
  hub: '/hub',
  hubGp: '/hub',
  // Migrada a ruta canonica el 2026-12-10.
  proyectos: '/proyectos',
  academy: '/v2/academy',
  // Migrada a ruta canonica el 2026-12-10.
  blog: '/blog',
  // Migrada a ruta canonica el 2026-12-10.
  sistemasDigitales: '/sistemas-digitales',
  inventario: '/v2/landings/inventario',
  desarrolloWeb: '/v2/landings/desarrollo-web',
  gestorProyectos: '/v2/landings/gestor-proyectos',
}

export const V2_NAV_LINKS = [
  { key: 'sistemas-digitales', label: 'Sistemas Digitales', path: V2_ROUTES.sistemasDigitales, items: [] },
  { key: 'proyectos', label: 'Proyectos', path: V2_ROUTES.proyectos, items: [] },
  { key: 'hub', label: 'Qaway Hub', path: V2_ROUTES.hub, items: [] },
  {
    key: 'academy',
    label: 'Academy',
    path: V2_ROUTES.academy,
    items: [
      { label: 'Acceder', path: '/login?redirect=/academy/app/panel', newTab: true },
      { label: 'Cursos', path: '/v2/academy/app/cursos', newTab: true },
    ],
  },
  { key: 'blog', label: 'Blog', path: V2_ROUTES.blog, items: [] },
]
