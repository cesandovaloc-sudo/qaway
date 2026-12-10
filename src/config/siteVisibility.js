const SITE_MODE = import.meta.env.MODE || 'development'

export const isPublicSiteMode = SITE_MODE === 'public'

export const ACADEMY_CONFIG = {
  mode: 'dev_only', // 'dev_only' (pruebas locales) | 'native' (dentro de web) | 'external' (subdominio)
  externalUrl: 'https://academy.qawaylab.com',
  localUrl: '/academy/app',
}

export const routeVisibility = {
  inicio: true,
  estudio: false,
  proyectos: true,
  brief: true,
  sistemasDigitales: true,
  academy: false,
  hub: true,
  recursos: false,
  blog: true,
  landings: true,
  auth: true,
  pruebas: false,
  onboarding: true,
}

const publicPathAllowList = new Set([
  '/',
  '/inicio-v3',
  '/blog',
  '/blog/:category',
  '/blog/articulo/:id',
  '/carrito',
  '/carrito/checkout',
  '/carrito/compras',
  '/checkout',
  '/editor/:id',
  '/editor/new',
  '/formularios/test-preparacion-digital',
  '/hub',
  '/hub/blog-editor',
  '/hub/blog-editor/editor/:id',
  '/hub/biblioteca',
  '/hub/inventario',
  '/hub/criterios',
  '/hub/rag',
  '/hub/pagos',
  '/hub/pagos/checkout',
  '/hub/pagos/purchases',
  '/landings/desarrollo-web',
  '/landings/identidad-visual',
  '/landings/inventario',
  '/hub/landings/inventario',
  '/landings/sistema-contenido-notion',
  '/login',
  '/registrarse',
  '/completar-perfil',
  '/onboarding',
  '/onboarding/:paso',
  '/portal/:slug',
  '/proyectos',
  '/proyectos/aurea-skincare',
  '/proyectos/panaderia-josue',
  '/proyectos/vallet',
  '/proyectos/vallet/propiedad/departamento-miraflores',
  '/proyectos/vallet/propiedades',
  '/purchases',
  '/recursos',
  '/recursos/primeros-flujos-ia',
  '/sistemas-digitales',
])

const navigationRegistry = [
  {
    key: 'estudio',
    label: 'Estudio',
    path: '/estudio',
    navbar: true,
    footerGroup: 'areas',
  },
  {
    key: 'sistemasDigitales',
    label: 'Sistemas digitales',
    path: '/sistemas-digitales',
    navbar: true,
    footerGroup: 'areas',
  },
  {
    key: 'academy',
    label: 'Academy',
    path: '/academy',
    navbar: true,
    footerGroup: 'areas',
  },
  {
    key: 'hub',
    label: 'Qaway Hub',
    path: '/hub',
    navbar: true,
    footerGroup: 'areas',
  },
  {
    key: 'recursos',
    label: 'Recursos',
    path: '/recursos',
    navbar: true,
    footerGroup: 'resources',
  },
  {
    key: 'blog',
    label: 'Blog',
    path: '/blog',
    navbar: true,
    footerGroup: 'resources',
  },
  {
    key: 'proyectos',
    label: 'Proyectos',
    path: '/proyectos',
    navbar: true,
    footerGroup: 'areas',
  },
]

export function isRouteEnabled(routeKey) {
  if (!isPublicSiteMode) return true
  return Boolean(routeVisibility[routeKey])
}

export function isPublicPathAllowed(pathname) {
  if (!isPublicSiteMode) return true
  const normalizedPath = pathname === '/' ? '/' : pathname.replace(/\/$/, '')
  if (publicPathAllowList.has(normalizedPath)) return true

  for (const allowed of publicPathAllowList) {
    if (allowed.includes(':')) {
      const pattern = '^' + allowed.replace(/:[a-zA-Z0-9_]+/g, '[^/]+') + '$'
      if (new RegExp(pattern).test(normalizedPath)) return true
    }
  }
  return false
}

function isLinkVisible(link) {
  return isRouteEnabled(link.key) && isPublicPathAllowed(link.path)
}

export function getNavbarLinks() {
  return navigationRegistry.filter((link) => link.navbar && isLinkVisible(link))
}

export function getFooterLinks(group) {
  return navigationRegistry.filter(
    (link) => link.footerGroup === group && isLinkVisible(link)
  )
}

export const publicRouteKeys = new Set(
  Object.entries(routeVisibility)
    .filter(([, enabled]) => enabled)
    .map(([key]) => key)
)

export const publicPaths = Array.from(publicPathAllowList)

