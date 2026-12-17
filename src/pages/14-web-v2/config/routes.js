/**
 * Rutas canónicas y navegación del sitio público (Qaway Lab).
 * Fuente única de verdad para Navbar y enlaces internos.
 */
export const V2_ROUTES = {
  // La home ya es canonica: la web azul vive en "/" desde 2026-12-10.
  home: '/',
  // Migrada a ruta canonica el 2026-12-10: la portada azul vive en "/hub".
  hub: '/hub',
  hubGp: '/hub',
  // Migrada a ruta canonica el 2026-12-10.
  proyectos: '/proyectos',
  academy: '/academy',
  // Migrada a ruta canonica el 2026-12-10.
  blog: '/blog',
  // Migrada a ruta canonica el 2026-12-10.
  sistemasDigitales: '/sistemas-digitales',
  inventario: '/landings/inventario',
  desarrolloWeb: '/landings/desarrollo-web',
  gestorProyectos: '/landings/gestor-proyectos',
}

export const NAV_LINKS = [
  { key: 'sistemasDigitales', label: 'Sistemas Digitales', path: V2_ROUTES.sistemasDigitales, items: [] },
  { key: 'proyectos', label: 'Proyectos', path: V2_ROUTES.proyectos, items: [] },
  { key: 'hub', label: 'Qaway Hub', path: V2_ROUTES.hub, items: [] },
  {
    key: 'academy',
    label: 'Academy',
    path: V2_ROUTES.academy,
    items: [
      { label: 'Acceder', path: '/login?redirect=/academy/app/panel', newTab: true },
      { label: 'Cursos', path: '/academy/app/cursos', newTab: true },
    ],
  },
  { key: 'blog', label: 'Blog', path: V2_ROUTES.blog, items: [] },
]

export const V2_NAV_LINKS = NAV_LINKS
