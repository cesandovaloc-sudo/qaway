import { lazy, useEffect, useState } from 'react'
import { RouteSuspense, RouteLoading } from './RouteSuspense'
import { GestorRouteLoading } from './GestorRouteLoading'
import { getSupabaseClient } from '@/pages/5-qaway-hub/14-blog/services/supabaseClient'
import { getSesionCompartida } from './sessionCache'
import { Routes, Route, Navigate, useLocation, useParams } from 'react-router-dom'
import Layout from '@/components/layout/Layout'
import ScrollToTop from '@/components/layout/ScrollToTop'
import AuthLinkHandler from '@/router/AuthLinkHandler'
import HubAccessGuard from './HubAccessGuard'
import InicioPage from '@/pages/1-inicio/InicioPage.jsx'
// InicioPage se deja estático: RootIndexRoute lo renderiza directamente.
const InicioPageV3 = lazy(() => import('@/pages/1-inicio/InicioPageV3.jsx'))
import AuthShell from '@/pages/auth/AuthShell'
import LoginPage from '@/pages/auth/LoginPage'
import UpdatePasswordPage from '@/pages/auth/UpdatePasswordPage'
import RegisterPage from '@/pages/auth/RegisterPage'
// Páginas secundarias: se descargan solo al abrir su ruta. Antes engordaban
// el índice aunque el usuario entrara directo a /hub/gestor_proyectos.
const EstudioModule = () => import('@/pages/2-estudio')
const EstudioPage = lazy(() => EstudioModule().then((m) => ({ default: m.EstudioPage })))
const EstudioLayout = lazy(() => EstudioModule().then((m) => ({ default: m.EstudioLayout })))
const BrandingDigitalPage = lazy(() => EstudioModule().then((m) => ({ default: m.BrandingDigitalPage })))
const ContenidoVisualPage = lazy(() => EstudioModule().then((m) => ({ default: m.ContenidoVisualPage })))
const PresenciaProfesionalPage = lazy(() => EstudioModule().then((m) => ({ default: m.PresenciaProfesionalPage })))
const EstudioEstrategiaDigitalPage = lazy(() => EstudioModule().then((m) => ({ default: m.EstrategiaDigitalPage })))
const ConsultoriaPage = lazy(() => EstudioModule().then((m) => ({ default: m.ConsultoriaPage })))
const SistemasDigitalesPage = lazy(() => import('@/pages/3-sistemas-digitales/SistemasDigitalesPage'))
const AutomatizacionPage = lazy(() => import('@/pages/3-sistemas-digitales/1-automatizacion').then((m) => ({ default: m.AutomatizacionPage })))
const CanalesDigitalesPage = lazy(() => import('@/pages/3-sistemas-digitales/2-canales-digitales').then((m) => ({ default: m.CanalesDigitalesPage })))
const WebsYLandingsPage = lazy(() => import('@/pages/3-sistemas-digitales/3-webs-y-landings').then((m) => ({ default: m.WebsYLandingsPage })))
const CRMDatosDashboardsPage = lazy(() => import('@/pages/3-sistemas-digitales/4-crm-datos-dashboards').then((m) => ({ default: m.CRMDatosDashboardsPage })))
const AgentesIAPage = lazy(() => import('@/pages/3-sistemas-digitales/5-agentes-ia').then((m) => ({ default: m.AgentesIAPage })))
const HerramientasInternasPage = lazy(() => import('@/pages/3-sistemas-digitales/6-herramientas-internas').then((m) => ({ default: m.HerramientasInternasPage })))
const SistemasEstrategiaDigitalPage = lazy(() => import('@/pages/3-sistemas-digitales/7-estrategia-digital').then((m) => ({ default: m.EstrategiaDigitalPage })))
const RecursosPage = lazy(() => import('@/pages/6-recursos/RecursosPage'))
const BlogPage = lazy(() => import('@/pages/7-blog/BlogPage'))
const ArticleDetailPage = lazy(() => import('@/pages/7-blog/ArticleDetailPage'))
import NotFoundPage from '@/pages/NotFoundPage'

// Code-splitting para herramientas administrativas del Hub y páginas secundarias
const AcademyRealAppPage = lazy(() => import('@/pages/5-qaway-hub/3-academy/AcademyAppPage'))
const AcademyCoursesV2Page = lazy(() => import('@/pages/14-web-v2/academy/AcademyCoursesV2Page'))
// Bootcamp "Cero a Despliegue": app autocontenida (diseño oscuro propio).
const BootcampLayout = lazy(() => import('@/pages/4-academy/3-bootcamp/BootcampLayout'))
const BootcampHomePage = lazy(() => import('@/pages/4-academy/3-bootcamp/BootcampHomePage'))
const BootcampLandingPage = lazy(() => import('@/pages/4-academy/3-bootcamp/landing/BootcampLandingPage'))
const BootcampCalculadoraPage = lazy(() => import('@/pages/4-academy/3-bootcamp/calculadora/CalculadoraCostosPage'))
const BootcampFichaNegocioPage = lazy(() => import('@/pages/4-academy/3-bootcamp/ficha-negocio/FichaNegocioPage'))
const BootcampPromptsPage = lazy(() => import('@/pages/4-academy/3-bootcamp/prompts/PromptsPage'))
const BootcampLinksPage = lazy(() => import('@/pages/4-academy/3-bootcamp/links/LinksPage'))
const BootcampChecklistPage = lazy(() => import('@/pages/4-academy/3-bootcamp/checklist/ChecklistPage'))
const BootcampDashboardPage = lazy(() => import('@/pages/4-academy/3-bootcamp/dashboard/DashboardPage'))
const HubPage = lazy(() => import('@/pages/5-qaway-hub/HubPage'))
const HubPanelPage = lazy(() => import('@/pages/5-qaway-hub/0-panel/HubPanelPage'))
const BlogEditorPage = lazy(() => import('@/pages/5-qaway-hub/14-blog/BlogEditorPage'))
const CRMPage = lazy(() => import('@/pages/5-qaway-hub/1-crm/CRMPage'))
const ModuloModeloShellPage = lazy(() => import('@/pages/5-qaway-hub/1-crm/src/modules/modulo/ModuloModeloView'))
const OptimizadorWebpHubPage = lazy(() => import('@/pages/5-qaway-hub/y-herramientas-publicas/2-optimizador-webp/OptimizadorWebpHubPage'))
const InstagramExtractorPage = lazy(() => import('@/pages/5-qaway-hub/y-herramientas-publicas/1-descargador-ig/InstagramExtractorPage'))
const ThemeStudioPreviewPage = lazy(() => import('@/pages/5-qaway-hub/y-librerías/3-qawaylab-theme/src/App'))
const ClinicaAppPage = lazy(() => import('@/pages/5-qaway-hub/6-clinicas/src/App'))
const MarketingStudioPage = lazy(() => import('@/pages/5-qaway-hub/7-creador de Contenido/3-marketing-studio/MarketingStudioPage'))
const CreadorContenidoPage = lazy(() => import('@/pages/5-qaway-hub/7-creador de Contenido/2-creador-modular/CreadorContenidoPage'))
const CreativeStudioPage = lazy(() => import('@/pages/5-qaway-hub/7-creador de Contenido/1-creative-studio/CreativeStudioPage'))
const AgentesHubPage = lazy(() => import('@/pages/5-qaway-hub/2-agentes/AgentesHubPage'))
const MascotaPage = lazy(() => import('@/pages/5-qaway-hub/0-Estructuras SaaS/3- Tutorial/qaway-mascota-react/MascotaPage'))
const TutorialOnboardingPage = lazy(() => import('@/pages/5-qaway-hub/0-Estructuras SaaS/3- Tutorial/TutorialOnboardingPage'))
const AgendaAppPage = lazy(() => import('@/pages/5-qaway-hub/5-agendas/AgendaAppPage'))
// PagosAppPage archivado como backup — checkout vive 100% en 8-inventario
const InventarioAppPage = lazy(() => import('@/pages/5-qaway-hub/8-inventario/InventarioAppPage'))
// Gestor de Proyectos (app consolidada y oficial)
const loadGestorProyectosApp = () => import('@/pages/5-qaway-hub/4-gestor_proyectos/GestorProyectosAppPage')
const GestorProyectosAppPage = lazy(loadGestorProyectosApp)
const CriteriosAppPage = lazy(() => import('@/pages/5-qaway-hub/10-rag-hub/CriteriosAppPage'))
const PreguntasFrecuentesAppPage = lazy(() => import('@/pages/5-qaway-hub/11-banco-casuisticas/PreguntasFrecuentesAppPage'))
const PreguntasFrecuentesAdminAppPage = lazy(() => import('@/pages/5-qaway-hub/11-banco-casuisticas/PreguntasFrecuentesAdminAppPage'))
// Centro de Notificaciones y Perfiles (núcleo compartido del Hub)
const NotificacionesAppPage = lazy(() => import('@/pages/5-qaway-hub/y-librerías/1-Notificaciones/NotificacionesAppPage'))
// Tienda de cliente: las páginas viven en inventario y se sirven aquí, dentro
// del Layout, para que lleven el navbar oficial de Qaway Lab.
const TiendaClientePage = lazy(() => import('@/pages/5-qaway-hub/8-inventario/TiendaClientePage'))
const TiendaCarritoPage = lazy(() => import('@/pages/5-qaway-hub/8-inventario/src/pages/CartPage'))
const TiendaCheckoutPage = lazy(() => import('@/pages/5-qaway-hub/8-inventario/src/pages/CheckoutPage'))
const TiendaComprasPage = lazy(() => import('@/pages/5-qaway-hub/8-inventario/src/pages/PurchasesPage'))
const QawayTiendaApp = lazy(() => import('@/pages/5-qaway-hub/9-qaway-tienda/src/TiendaApp'))
const CreadorActasAppPage = lazy(() => import('@/pages/5-qaway-hub/13-Creador Actas/src/CreadorActasAppPage'))
const CreativeStudioReactAppPage = lazy(() => import('@/pages/5-qaway-hub/7-creador de Contenido/qaway-creative-studio-react/qaway-creative-studio-react/src/CreativeStudioReactAppPage'))

// Recursos y Landings secundarias
const EbookDigitalPage = lazy(() => import('@/pages/6-recursos/EbookDigitalPage'))
const RecursoVisorPage = lazy(() => import('@/pages/6-recursos/RecursoVisorPage'))
const PrimerosFlujosIAPage = lazy(() => import('@/pages/6-recursos/1-primeros-flujos IA/PrimerosFlujosIAPage'))
const OptimizadorImagenesWebpPage = lazy(() => import('@/pages/6-recursos/2-optimizador-imagenes-webp/OptimizadorImagenesWebpPage'))
const LandingsPage = lazy(() => import('@/pages/8-landings/LandingsPage'))
const SistemaContenidosNotionLandingPage = lazy(() => import('@/pages/8-landings/1-sistema-contenido-notion/SistemaContenidosNotionLandingPage'))
const IdentidadVisualLandingPage = lazy(() => import('@/pages/8-landings/2-identidad-visual/IdentidadVisualLandingPage'))
const ContableLandingPage = lazy(() => import('@/pages/8-landings/3-contable/ContableLandingPage'))
const RestauracionFotograficaPage = lazy(() => import('@/pages/8-landings/4-restauracion-fotografica/RestauracionFotograficaPage'))
const FotografiaLinkedinPage = lazy(() => import('@/pages/8-landings/5-fotografia-linkedin/FotografiaLinkedinPage'))
const RestauracionFotografica2Page = lazy(() => import('@/pages/8-landings/6-restauracion-fotografica2/RestauracionFotografica2Page'))
const DesarrolloWebQawayPage = lazy(() => import('@/pages/8-landings/8-desarollo web/DesarrolloWebQawayPage.jsx'))
const StaticLandingFrame = lazy(() => import('@/pages/8-landings/StaticLandingFrame.jsx'))
const MondayInventarioLandingPage = lazy(() => import('@/pages/8-landings/0-hub/3-inventario/MondayInventarioLandingPage.jsx'))
// Web v2 (pruebas locales encapsuladas bajo .qw-v2; no expuestas en siteVisibility.js)
const InventarioLandingV2Page = lazy(() => import('@/pages/14-web-v2/landings/inventario/InventarioLandingV2Page.jsx'))
const DesarrolloWebV2Page = lazy(() => import('@/pages/14-web-v2/landings/desarrollo-web/DesarrolloWebV2Page.jsx'))
const AcademyV2Page = lazy(() => import('@/pages/14-web-v2/academy/AcademyV2Page.jsx'))
const GestorProyectosLandingV2Page = lazy(() => import('@/pages/14-web-v2/landings/gestor-proyectos/GestorProyectosLandingV2Page.jsx'))
const BriefBrandingPage = lazy(() => import('@/pages/10-briefs/BriefBrandingPage.jsx'))
// RutasPage se usa directo en <Route> (sin RouteSuspense): se deja estático.
import RutasPage from '@/pages/12-rutas/RutasPage.jsx'
const BibliotecaPage = lazy(() => import('@/pages/5-qaway-hub/y-herramientas-publicas/biblioteca/BibliotecaPage.jsx'))
// Capturador de Previews: app local scoped (todo su CSS bajo `.cap-v1`).
// El router solo importa su punto de entrada; no conoce sus internos.
const CapturadorPreviewsPage = lazy(() => import('@/pages/5-qaway-hub/y-herramientas-publicas/3.1-app_capturador/index.jsx'))
// Qaway Visual Docs: panel de control del motor local de instructivos visuales.
// Su CSS vive 100% bajo `.qvd-app`; el router solo conoce su punto de entrada.
const VisualDocsAppPage = lazy(() => import('@/pages/5-qaway-hub/16-Creador de Isntructivos/src/VisualDocsAppPage.jsx'))
const InvitarPage = lazy(() => import('@/pages/5-qaway-hub/y-Alta_y_acceso/invitar/InvitarPage.jsx'))
const HubOnboardingPage = lazy(() => import('@/pages/5-qaway-hub/y-Alta_y_acceso/onboarding/HubOnboardingPage.jsx'))
// Perfil de empresa con la carátula de UpdatePasswordPage: se carga solo al abrirlo.
const CompletarPerfilPage = lazy(() => import('@/pages/auth/CompletarPerfilPage.jsx'))

// Suite de Formularios & Tests Interactivos (10-briefs/1- Formularios)
const FormulariosShowcasePage = lazy(() => import('@/pages/10-briefs/1- Formularios/FormulariosShowcasePage.jsx'))
const DiagnosticoSplitStudio = lazy(() => import('@/pages/10-briefs/1- Formularios/1-DiagnosticoSplitStudio.jsx'))
const AsistenteConversacionalHub = lazy(() => import('@/pages/10-briefs/1- Formularios/2-AsistenteConversacionalHub.jsx'))
const TypeformFluidExperience = lazy(() => import('@/pages/10-briefs/1- Formularios/3-TypeformFluidExperience.jsx'))
const TrelloInteractiveBoardForm = lazy(() => import('@/pages/10-briefs/1- Formularios/4-TrelloInteractiveBoardForm.jsx'))
const NotionInteractiveWorkspaceForm = lazy(() => import('@/pages/10-briefs/1- Formularios/5-NotionInteractiveWorkspaceForm.jsx'))
const AirbnbWizardCardDeck = lazy(() => import('@/pages/10-briefs/1- Formularios/6-AirbnbWizardCardDeck.jsx'))
const TestPreparacionDigital = lazy(() => import('@/pages/10-briefs/1- Formularios/7-TestPreparacionDigital.jsx'))

// Proyectos (portada estática + subproyectos aislados por ruta con lazy loading para que sus CSS/tipografías no se filtren al inicio)
const ProyectosPage = lazy(() => import('@/pages/11-Proyectos/ProyectosPage.jsx'))
const ProyectosPageV2 = lazy(() => import('@/pages/11-Proyectos/ProyectosPageV2.jsx'))
const TemplateDemo = lazy(() => import('@/pages/11-Proyectos/2-Sistemas-digitales/3-Webs-y-landings/TemplateDemo'))
const HorizontePage = lazy(() => import('@/pages/11-Proyectos/2-Sistemas-digitales/3-Webs-y-landings/5-horizonte/HorizontePage'))
const HorizontePageReal = lazy(() => import('@/pages/11-Proyectos/2-Sistemas-digitales/3-Webs-y-landings/5-horizonte/HorizontePageReal'))
const EpcPage = lazy(() => import('@/pages/11-Proyectos/2-Sistemas-digitales/3-Webs-y-landings/10-EPC estudio contable/EpcPage'))
const CoraVetAppPage = lazy(() => import('@/pages/11-Proyectos/2-Sistemas-digitales/3-Webs-y-landings/CoraVet/CoraVetAppPage'))
const HorizonteBackupPage = lazy(() => import('@/pages/11-Proyectos/2-Sistemas-digitales/3-Webs-y-landings/5-horizonte/HorizonteBackupPage'))
const PlantoraPage = lazy(() => import('@/pages/11-Proyectos/2-Sistemas-digitales/3-Webs-y-landings/8_Planta/PlantoraPage'))
const AureaSkincarePage = lazy(() => import('@/pages/11-Proyectos/2-Sistemas-digitales/3-Webs-y-landings/7-skin-care/aurea-skincare-web/AureaSkincarePage'))
const PanaderiaPage = lazy(() => import('@/pages/11-Proyectos/2-Sistemas-digitales/3-Webs-y-landings/4-Panadería Josué/PanaderiaPage'))
const SaniclickPage = lazy(() => import('@/pages/11-Proyectos/2-Sistemas-digitales/3-Webs-y-landings/9-Saniclck/SaniclickPage'))
const DentalPage = lazy(() => import('@/pages/11-Proyectos/2-Sistemas-digitales/3-Webs-y-landings/3-Dental/DentalPage'))
const MesaSelectaPage = lazy(() => import('@/pages/11-Proyectos/2-Sistemas-digitales/3-Webs-y-landings/2-MesaSelecta/MesaSelectaPage'))
const ValletInmobiliariaPage = lazy(() => import('@/pages/11-Proyectos/2-Sistemas-digitales/3-Webs-y-landings/11-Vallet Immobiliaria/ValletInmobiliariaPage'))
const ValletPropertyDetailPage = lazy(() => import('@/pages/11-Proyectos/2-Sistemas-digitales/3-Webs-y-landings/11-Vallet Immobiliaria/ValletPropertyDetailPage'))
const ValletCatalogPage = lazy(() => import('@/pages/11-Proyectos/2-Sistemas-digitales/3-Webs-y-landings/11-Vallet Immobiliaria/ValletCatalogPage'))
import { isPublicSiteMode, isRouteEnabled, isPublicPathAllowed } from '@/config/siteVisibility'

function ProtectedRoute({ children }) {
  const location = useLocation()
  const [checking, setChecking] = useState(true)
  const [authed, setAuthed] = useState(false)

  useEffect(() => {
    let alive = true
    const resolve = (ok) => { if (alive) { setAuthed(ok); setChecking(false) } }
    const sb = getSupabaseClient()
    if (!sb) {
      const token = sessionStorage.getItem('qaway_auth_token') || localStorage.getItem('qaway_auth_token')
      resolve(Boolean(token))
      return
    }
    // HubAccessGuard reutiliza esta misma promesa: una sola petición de sesión.
    getSesionCompartida()
      .then(({ data }) => resolve(Boolean(data.session)))
      .catch(() => resolve(false))
    return () => { alive = false }
  }, [])

  if (checking) return <RouteLoading />
  if (!authed) {
    return <Navigate to={`/login?redirect=${encodeURIComponent(location.pathname + location.search)}`} replace />
  }
  return <HubAccessGuard>{children}</HubAccessGuard>
}

function renderRoute(routeKey, element, fallback = null) {
  if (isRouteEnabled(routeKey)) return <RouteSuspense fallback={fallback}>{element}</RouteSuspense>
  return <Navigate to="/" replace />
}

/** Gestor: un solo loader (barras azules + QAWAY CARGANDO) y descarga en paralelo al guard. */
function renderGestorRoute(element) {
  if (isRouteEnabled('hub')) void loadGestorProyectosApp()
  const fallback = <GestorRouteLoading />
  return renderRoute('hub', <HubAccessGuard loadingFallback={fallback}>{element}</HubAccessGuard>, fallback)
}

/**
 * Compatibilidad del Gestor de Proyectos 2: sus URLs públicas antiguas
 * (`/gestor_proyectos/...`) ahora viven como módulo del Hub. Redirige
 * conservando el subcamino y el query string.
 */
function LegacyGestorVerdeRedirect() {
  return <Navigate to="/hub/gestor_proyectos" replace />
}

function LegacyGestorProyectosRedirect() {
  const location = useLocation()
  const rest = location.pathname.replace(/^\/gestor_proyectos/, '')
  return <Navigate to={`/hub/gestor_proyectos${rest}${location.search}`} replace />
}

function renderPublicPathRoute(routeKey, pathname, element, fallback = null) {
  if (isRouteEnabled(routeKey) && isPublicPathAllowed(pathname)) return <RouteSuspense fallback={fallback}>{element}</RouteSuspense>
  return <Navigate to="/" replace />
}

function PublicPathRoute({ routeKey, children, fallback = '/', suspenseFallback = null }) {
  const location = useLocation()
  if (isRouteEnabled(routeKey) && isPublicPathAllowed(location.pathname)) return <RouteSuspense fallback={suspenseFallback}>{children}</RouteSuspense>
  return <Navigate to={fallback} replace />
}

/**
 * Redirección canónica que CONSERVA el query string.
 *
 * Es imprescindible en dos casos: la vuelta de la pasarela
 * (`?payment_id=…&status=…`) y los enlaces de la landing (`?add=<plan>`).
 * Con un `<Navigate>` pelado esos parámetros se perdían.
 */
function RedirectTo({ to }) {
  const location = useLocation()
  return <Navigate to={`${to}${location.search}`} replace />
}

/** Envuelve una página de la tienda con el AuthProvider que `useAuth` exige. */
function Tienda({ children }) {
  return <RouteSuspense><TiendaClientePage>{children}</TiendaClientePage></RouteSuspense>
}

function CoursesCanonicalRedirect() {
  const { slug } = useParams()
  return <Navigate to={slug ? `/academy/app/cursos/${slug}` : '/academy/app/cursos'} replace />
}

function AdminCanonicalRedirect() {
  const location = useLocation()
  const subpath = location.pathname.replace(/^\/admin\/?/, '')
  return <Navigate to={`/academy/app/admin/${subpath}${location.search}`} replace />
}

/** Alias heredados de la web v2 para el blog, ya con ruta canonica. */
function V2BlogArticleRedirect() {
  const { id } = useParams()
  const location = useLocation()
  return <Navigate to={`/blog/articulo/${id}${location.search}`} replace />
}

function V2BlogCategoryRedirect() {
  const { category } = useParams()
  const location = useLocation()
  return <Navigate to={`/blog/${category}${location.search}`} replace />
}

/** Alias heredado de /v2/academy/app/* hacia la ruta canonica /academy/app/*. */
function V2AcademyAppRedirect() {
  const location = useLocation()
  const rest = location.pathname.replace(/^\/v2\/academy\/app\/?/, '')
  const target = rest ? `/academy/app/${rest}` : '/academy/app'
  return <Navigate to={`${target}${location.search}`} replace />
}

function RootIndexRoute() {
  if (typeof window !== 'undefined' && window.location.hash) {
    const hash = window.location.hash
    if (hash.includes('error')) {
      const params = new URLSearchParams(hash.replace(/^#/, ''))
      const qs = new URLSearchParams({
        linkError: params.get('error_code') || 'unknown',
        linkErrorDesc: params.get('error_description') || 'El enlace es inválido o ha expirado.',
      })
      return <Navigate to={`/login?${qs.toString()}`} replace />
    }
    if (hash.includes('type=recovery')) {
      return <Navigate to={`/update-password${hash}`} replace />
    }
    if (hash.includes('access_token') || hash.includes('type=signup')) {
      return <Navigate to={`/onboarding/tu-plan${hash}`} replace />
    }
  }
  return <InicioPage />
}

export default function AppRouter() {
  const notFoundElement = <NotFoundPage />

  return (
    <>
      <AuthLinkHandler />
      <ScrollToTop />
      <Routes>
        <Route
          path="/landings/sistema-contenido-notion"
          element={renderPublicPathRoute('landings', '/landings/sistema-contenido-notion', <SistemaContenidosNotionLandingPage />)}
        />
        <Route
          path="/landings/identidad-visual"
          element={renderPublicPathRoute('landings', '/landings/identidad-visual', <IdentidadVisualLandingPage />)}
        />
        <Route
          path="/landings/contable"
          element={renderPublicPathRoute('landings', '/landings/contable', <ContableLandingPage />)}
        />
        <Route
          path="/landings/restauracion-fotografica"
          element={renderPublicPathRoute('landings', '/landings/restauracion-fotografica', <RestauracionFotograficaPage />)}
        />
        <Route
          path="/landings/fotografia-linkedin"
          element={renderPublicPathRoute('landings', '/landings/fotografia-linkedin', <FotografiaLinkedinPage />)}
        />
        <Route
          path="/landings/restauracion-fotografica2"
          element={renderPublicPathRoute('landings', '/landings/restauracion-fotografica2', <RestauracionFotografica2Page />)}
        />
        <Route
          path="/landings/desarrollo-web"
          element={renderPublicPathRoute('landings', '/landings/desarrollo-web', <DesarrolloWebQawayPage />)}
        />
        <Route
          path="/landings/desarrollo-web-superpower"
          element={renderPublicPathRoute('landings', '/landings/desarrollo-web-superpower', <DesarrolloWebQawayPage />)}
        />
        <Route
          path="/landings/hostinger"
          element={renderPublicPathRoute('landings', '/landings/hostinger', <DesarrolloWebQawayPage />)}
        />
        <Route
          path="/landings/desarrollo-web-hostinger"
          element={renderPublicPathRoute('landings', '/landings/desarrollo-web-hostinger', <DesarrolloWebQawayPage />)}
        />
        <Route
          path="/landings/desarrollo-web-qaway"
          element={renderPublicPathRoute('landings', '/landings/desarrollo-web-qaway', <DesarrolloWebQawayPage />)}
        />
        <Route
          path="/landings/inventario"
          element={<RouteSuspense><MondayInventarioLandingPage /></RouteSuspense>}
        />
        <Route
          path="/landings/jessica-ramirez/v1"
          element={<RouteSuspense><StaticLandingFrame src="/landings/jessica-ramirez/v1/index.html" title="Landing Jessica Ramírez v1" /></RouteSuspense>}
        />
        <Route
          path="/landings/jessica-ramirez/v2"
          element={<RouteSuspense><StaticLandingFrame src="/landings/jessica-ramirez/v2/index.html" title="Landing Jessica Ramírez v2" /></RouteSuspense>}
        />
        <Route
          path="/landings/jessica-ramirez/v3"
          element={<RouteSuspense><StaticLandingFrame src="/landings/jessica-ramirez/v3/index.html" title="Landing Jessica Ramírez v3" /></RouteSuspense>}
        />
        <Route
          path="/landings/valeria-mendoza"
          element={<RouteSuspense><StaticLandingFrame src="/landings/valeria-mendoza/index.html" title="Landing Valeria Mendoza" /></RouteSuspense>}
        />
        <Route
          path="/hub/landings/inventario"
          element={<RouteSuspense><MondayInventarioLandingPage /></RouteSuspense>}
        />
        <Route
          path="/v2/landings/inventario"
          element={<RouteSuspense fallback={<GestorRouteLoading />}><InventarioLandingV2Page /></RouteSuspense>}
        />
        <Route
          path="/v2/landings/desarrollo-web"
          element={<RouteSuspense fallback={<GestorRouteLoading />}><DesarrolloWebV2Page /></RouteSuspense>}
        />
        {/* Home canonica: la pagina azul trae su propio shell
            (NavbarV2/FooterV2), por eso NO se monta dentro de <Layout />.
            Montarla ahi duplicaria navbar y footer. */}
        <Route
          path="/"
          element={<RouteSuspense fallback={<GestorRouteLoading />}><RootIndexRoute /></RouteSuspense>}
        />
        {/* Alias heredado de la web v2 mientras se migraban las vistas. */}
        <Route path="/v2" element={<Navigate to="/" replace />} />
        <Route
          path="/academy"
          element={<RouteSuspense fallback={<GestorRouteLoading />}><AcademyV2Page /></RouteSuspense>}
        />
        <Route
          path="/academy/app/cursos"
          element={<RouteSuspense fallback={<GestorRouteLoading />}><AcademyCoursesV2Page /></RouteSuspense>}
        />
        {/* Alias heredados de la web v2 para Academy, ya con ruta canonica. */}
        <Route path="/v2/academy" element={<Navigate to="/academy" replace />} />
        <Route path="/v2/academy/app/cursos" element={<Navigate to="/academy/app/cursos" replace />} />
        <Route path="/v2/academy/app/*" element={<V2AcademyAppRedirect />} />
        {/* Blog: indice y detalle azules con su propio shell (NavbarV2/FooterV2),
            por eso se montan top-level y NO dentro de <Layout />. */}
        <Route
          path="/blog"
          element={renderPublicPathRoute('blog', '/blog', <BlogPage />, <GestorRouteLoading />)}
        />
        <Route
          path="/blog/articulo/:id"
          element={<PublicPathRoute routeKey="blog" fallback="/blog"><ArticleDetailPage /></PublicPathRoute>}
        />
        <Route
          path="/blog/:category"
          element={<PublicPathRoute routeKey="blog" fallback="/blog" suspenseFallback={<GestorRouteLoading />}><BlogPage /></PublicPathRoute>}
        />
        {/* Alias heredados de la web v2. */}
        <Route path="/v2/blog" element={<Navigate to="/blog" replace />} />
        <Route path="/v2/blog/articulo/:id" element={<V2BlogArticleRedirect />} />
        <Route path="/v2/blog/:category" element={<V2BlogCategoryRedirect />} />
        {/* Sistemas Digitales: pagina azul con su propio shell (NavbarV2/FooterV2),
            por eso se monta top-level y NO dentro de <Layout />. */}
        <Route
          path="/sistemas-digitales"
          element={renderPublicPathRoute('sistemasDigitales', '/sistemas-digitales', <SistemasDigitalesPage />)}
        />
        {/* Alias heredado de la web v2. */}
        <Route path="/v2/sistemas-digitales" element={<Navigate to="/sistemas-digitales" replace />} />
        {/* Hub: portada azul con su propio shell (NavbarV2/FooterV2), por eso se
            monta top-level y NO dentro de <Layout />. Las apps del Hub
            (/hub/<modulo>) siguen dentro del Layout clasico, sin cambios. */}
        <Route
          path="/hub"
          element={renderPublicPathRoute('hub', '/hub', <HubPage />)}
        />
        {/* Alias heredados de la web v2. */}
        <Route path="/v2/hub" element={<Navigate to="/hub" replace />} />
        <Route path="/v2/hub-gp" element={<Navigate to="/hub" replace />} />
        {/* Proyectos: indice azul con su propio shell (NavbarV2/FooterV2),
            por eso se monta top-level y NO dentro de <Layout />. Los detalles
            de cada proyecto siguen en naranja dentro del Layout clasico. */}
        <Route
          path="/proyectos"
          element={renderPublicPathRoute('proyectos', '/proyectos', <ProyectosPage />)}
        />
        {/* Alias heredado de la web v2. */}
        <Route path="/v2/proyectos" element={<Navigate to="/proyectos" replace />} />
        <Route
          path="/v2/landings/gestor-proyectos"
          element={<RouteSuspense fallback={<GestorRouteLoading />}><GestorProyectosLandingV2Page /></RouteSuspense>}
        />
        <Route
          path="/inicio-v3"
          element={renderPublicPathRoute('inicio', '/inicio-v3', <InicioPageV3 />)}
        />
        <Route
          path="/proyectos/panaderia-josue"
          element={renderRoute('proyectos', <PanaderiaPage />)}
        />
        <Route
          path="/proyectos/aurea-skincare"
          element={renderRoute('proyectos', <AureaSkincarePage />)}
        />
        <Route
          path="/proyectos/plantora"
          element={renderRoute('proyectos', <PlantoraPage />)}
        />
        <Route
          path="/proyectos/saniclick"
          element={renderRoute('proyectos', <SaniclickPage />)}
        />
        <Route
          path="/proyectos/dental"
          element={renderRoute('proyectos', <DentalPage />)}
        />
        <Route
          path="/proyectos/mesa-selecta"
          element={renderRoute('proyectos', <MesaSelectaPage />)}
        />
        <Route
          path="/proyectos/vallet-inmobiliaria"
          element={renderRoute('proyectos', <ValletInmobiliariaPage />)}
        />
        <Route
          path="/proyectos/veller-inmobiliaria"
          element={renderRoute('proyectos', <ValletInmobiliariaPage />)}
        />
        <Route
          path="/proyectos/vallet"
          element={renderRoute('proyectos', <ValletInmobiliariaPage />)}
        />
        <Route
          path="/proyectos/vallet/propiedades"
          element={renderRoute('proyectos', <ValletCatalogPage />)}
        />
        <Route
          path="/proyectos/vallet-inmobiliaria/propiedades"
          element={renderRoute('proyectos', <ValletCatalogPage />)}
        />
        <Route
          path="/proyectos/vallet/propiedad/:slug"
          element={renderRoute('proyectos', <ValletPropertyDetailPage />)}
        />
        <Route
          path="/proyectos/vallet-inmobiliaria/propiedad/:slug"
          element={renderRoute('proyectos', <ValletPropertyDetailPage />)}
        />
        <Route
          path="/proyectos/veller"
          element={renderRoute('proyectos', <ValletInmobiliariaPage />)}
        />
        <Route
          path="/proyectos/epc/*"
          element={<RouteSuspense><EpcPage /></RouteSuspense>}
        />
        <Route
          path="/proyectos/coravet/*"
          element={<RouteSuspense><CoraVetAppPage /></RouteSuspense>}
        />
        <Route
          path="/hub/blog-editor"
          element={renderRoute('hub', <HubAccessGuard><BlogEditorPage /></HubAccessGuard>)}
        />
        <Route
          path="/hub/blog-editor/editor/:id"
          element={renderRoute('hub', <HubAccessGuard><BlogEditorPage /></HubAccessGuard>)}
        />
        <Route
          path="/editor/:id"
          element={renderRoute('hub', <HubAccessGuard><BlogEditorPage /></HubAccessGuard>)}
        />
        <Route
          path="/editor/new"
          element={renderRoute('hub', <HubAccessGuard><BlogEditorPage /></HubAccessGuard>)}
        />
        <Route
          path="/hub/marketing"
          element={renderRoute('hub', <HubAccessGuard><MarketingStudioPage /></HubAccessGuard>)}
        />
        <Route
          path="hub/marketing"
          element={renderRoute('hub', <HubAccessGuard><MarketingStudioPage /></HubAccessGuard>)}
        />
        <Route
          path="hub/agenda/*"
          element={renderRoute('hub', <HubAccessGuard><AgendaAppPage /></HubAccessGuard>)}
        />
        <Route
          path="hub/agenda"
          element={renderRoute('hub', <HubAccessGuard><AgendaAppPage /></HubAccessGuard>)}
        />
        <Route
          path="hub/clinica/*"
          element={renderRoute('hub', <HubAccessGuard><ClinicaAppPage /></HubAccessGuard>)}
        />
        <Route
          path="hub/clinica"
          element={renderRoute('hub', <HubAccessGuard><ClinicaAppPage /></HubAccessGuard>)}
        />
        <Route
          path="/hub/inventario/*"
          element={renderRoute('hub', <HubAccessGuard><InventarioAppPage /></HubAccessGuard>)}
        />
        <Route
          path="/hub/inventario"
          element={renderRoute('hub', <HubAccessGuard><InventarioAppPage /></HubAccessGuard>)}
        />
        <Route
          path="hub/inventario/*"
          element={renderRoute('hub', <HubAccessGuard><InventarioAppPage /></HubAccessGuard>)}
        />
        <Route
          path="hub/inventario"
          element={renderRoute('hub', <HubAccessGuard><InventarioAppPage /></HubAccessGuard>)}
        />
        <Route
          path="/inventario/*"
          element={renderRoute('hub', <HubAccessGuard><InventarioAppPage /></HubAccessGuard>)}
        />
        <Route
          path="/inventario"
          element={renderRoute('hub', <HubAccessGuard><InventarioAppPage /></HubAccessGuard>)}
        />
        <Route
          path="inventario/*"
          element={renderRoute('hub', <HubAccessGuard><InventarioAppPage /></HubAccessGuard>)}
        />
        <Route
          path="inventario"
          element={renderRoute('hub', <HubAccessGuard><InventarioAppPage /></HubAccessGuard>)}
        />
        {/* Gestor de Proyectos v1 (cortado): redirige a la app consolidada */}
        <Route path="/hub/proyectos/*" element={<Navigate to="/hub/gestor_proyectos" replace />} />
        <Route path="/hub/proyectos" element={<Navigate to="/hub/gestor_proyectos" replace />} />
        <Route path="hub/proyectos/*" element={<Navigate to="/hub/gestor_proyectos" replace />} />
        <Route path="hub/proyectos" element={<Navigate to="/hub/gestor_proyectos" replace />} />
        {/* Alias heredado: redirige a la app consolidada */}
        <Route path="/hub/gestor_proyecto_eliminar/*" element={<LegacyGestorVerdeRedirect />} />
        <Route path="/hub/gestor_proyecto_eliminar" element={<Navigate to="/hub/gestor_proyectos" replace />} />
        <Route path="hub/gestor_proyecto_eliminar/*" element={<LegacyGestorVerdeRedirect />} />
        <Route path="hub/gestor_proyecto_eliminar" element={<Navigate to="/hub/gestor_proyectos" replace />} />
        {/* Centro de Notificaciones y Perfiles: núcleo compartido del Hub */}
        <Route
          path="/hub/notificaciones/*"
          element={renderRoute('hub', <HubAccessGuard><NotificacionesAppPage /></HubAccessGuard>)}
        />
        <Route
          path="/hub/notificaciones"
          element={renderRoute('hub', <HubAccessGuard><NotificacionesAppPage /></HubAccessGuard>)}
        />
        <Route
          path="hub/notificaciones/*"
          element={renderRoute('hub', <HubAccessGuard><NotificacionesAppPage /></HubAccessGuard>)}
        />
        <Route
          path="hub/notificaciones"
          element={renderRoute('hub', <HubAccessGuard><NotificacionesAppPage /></HubAccessGuard>)}
        />
        {/* Compatibilidad: /hub/tareas redirige al módulo Tareas dentro de Gestor de Proyectos */}
        <Route path="/hub/tareas/*" element={<Navigate to="/hub/gestor_proyectos/tareas" replace />} />
        <Route path="/hub/tareas" element={<Navigate to="/hub/gestor_proyectos/tareas" replace />} />
        <Route path="hub/tareas/*" element={<Navigate to="/hub/gestor_proyectos/tareas" replace />} />
        <Route path="hub/tareas" element={<Navigate to="/hub/gestor_proyectos/tareas" replace />} />
        {/* Gestor de Proyectos: acceso directo para usuarios autorizados del proyecto. */}
        <Route
          path="/hub/gestor_proyecto/*"
          element={renderGestorRoute(<GestorProyectosAppPage />)}
        />
        <Route
          path="/hub/gestor_proyecto"
          element={renderGestorRoute(<GestorProyectosAppPage />)}
        />
        {/* Ruta canónica pública: Gestor de Proyectos. */}
        <Route
          path="/hub/gestor_proyectos/*"
          element={renderGestorRoute(<GestorProyectosAppPage />)}
        />
        <Route
          path="/hub/gestor_proyectos"
          element={renderGestorRoute(<GestorProyectosAppPage />)}
        />
        {/* Compatibilidad: URLs antiguas del Gestor sin el prefijo /hub. */}
        <Route path="/gestor_proyectos/*" element={<LegacyGestorProyectosRedirect />} />
        <Route path="/gestor_proyectos" element={<LegacyGestorProyectosRedirect />} />
        {/* RAG Hub (12-qaway_empresarial): nativo con shell oficial Hub */}
        <Route
          path="/hub/rag/*"
          element={renderRoute('hub', <CriteriosAppPage />)}
        />
        <Route
          path="/hub/rag"
          element={renderRoute('hub', <CriteriosAppPage />)}
        />
        <Route
          path="hub/rag/*"
          element={renderRoute('hub', <CriteriosAppPage />)}
        />
        <Route
          path="hub/rag"
          element={renderRoute('hub', <CriteriosAppPage />)}
        />
        {/* Redirección legacy desde /hub/criterios hacia /hub/rag */}
        <Route
          path="/hub/criterios/*"
          element={<Navigate to="/hub/rag" replace />}
        />
        <Route
          path="/hub/criterios"
          element={<Navigate to="/hub/rag" replace />}
        />
        <Route
          path="hub/criterios/*"
          element={<Navigate to="/hub/rag" replace />}
        />
        <Route
          path="hub/criterios"
          element={<Navigate to="/hub/rag" replace />}
        />
        {/* Banco de Casuísticas y Preguntas Frecuentes MINEDU - RUTA ADMINISTRADOR (Panel de Gestión Exclusivo) */}
        <Route
          path="/hub/casuisticas/admin"
          element={renderRoute('hub', <PreguntasFrecuentesAdminAppPage />)}
        />
        <Route
          path="hub/casuisticas/admin"
          element={renderRoute('hub', <PreguntasFrecuentesAdminAppPage />)}
        />
        <Route
          path="/hub/preguntas-frecuentes/admin"
          element={renderRoute('hub', <PreguntasFrecuentesAdminAppPage />)}
        />
        <Route
          path="hub/preguntas-frecuentes/admin"
          element={renderRoute('hub', <PreguntasFrecuentesAdminAppPage />)}
        />
        {/* Banco de Casuísticas y Preguntas Frecuentes MINEDU (12-qaway_empresarial): Vista Pública 100% Solo Consulta */}
        <Route
          path="/hub/preguntas-frecuentes/*"
          element={renderRoute('hub', <PreguntasFrecuentesAppPage />)}
        />
        <Route
          path="/hub/preguntas-frecuentes"
          element={renderRoute('hub', <PreguntasFrecuentesAppPage />)}
        />
        <Route
          path="hub/preguntas-frecuentes/*"
          element={renderRoute('hub', <PreguntasFrecuentesAppPage />)}
        />
        <Route
          path="hub/preguntas-frecuentes"
          element={renderRoute('hub', <PreguntasFrecuentesAppPage />)}
        />
        <Route
          path="/hub/casuisticas/*"
          element={renderRoute('hub', <PreguntasFrecuentesAppPage />)}
        />
        <Route
          path="/hub/casuisticas"
          element={renderRoute('hub', <PreguntasFrecuentesAppPage />)}
        />
        <Route
          path="hub/casuisticas/*"
          element={renderRoute('hub', <PreguntasFrecuentesAppPage />)}
        />
        <Route
          path="hub/casuisticas"
          element={renderRoute('hub', <PreguntasFrecuentesAppPage />)}
        />
        {/* Biblioteca: standalone FUERA del Layout → sin navbar, solo logo interno */}
        <Route
          path="/hub/biblioteca"
          element={renderRoute('hub', <BibliotecaPage />)}
        />
        <Route
          path="hub/biblioteca"
          element={renderRoute('hub', <BibliotecaPage />)}
        />
        {/* Capturador de Previews: standalone FUERA del Layout (sin navbar/footer de marca).
            CSS 100% scoped bajo `.cap-v1`; su código vive en 3.1-app_capturador. */}
        <Route
          path="/hub/capturador-previews"
          element={renderRoute('hub', <CapturadorPreviewsPage />)}
        />
        <Route
          path="hub/capturador-previews"
          element={renderRoute('hub', <CapturadorPreviewsPage />)}
        />
        {/* Qaway Visual Docs: standalone FUERA del Layout, con navegación propia. */}
        <Route
          path="/hub/visual-docs/*"
          element={renderRoute('hub', <VisualDocsAppPage />)}
        />
        <Route
          path="hub/visual-docs/*"
          element={renderRoute('hub', <VisualDocsAppPage />)}
        />
        {/* Mascota interactiva (React 19 + Framer Motion + SVG) */}
        <Route
          path="hub/mascota"
          element={renderRoute('hub', <MascotaPage />)}
        />
        {/* Tutorial Onboarding Interactivo React (Recreación exacta de Trello & Qaway Lab) */}
        <Route
          path="hub/tutorial"
          element={renderRoute('hub', <TutorialOnboardingPage />)}
        />
        <Route
          path="hub/onboarding"
          element={renderRoute('hub', <TutorialOnboardingPage />)}
        />
        {/* Creador de Contenido: standalone FUERA del Layout → sin navbar de marca */}
          <Route
            path="hub/creador-contenido"
            element={renderRoute('hub', <CreadorContenidoPage />)}
          />
          <Route
            path="hub/creador-actas/*"
            element={renderRoute('hub', <HubAccessGuard><CreadorActasAppPage /></HubAccessGuard>)}
          />
          <Route
            path="hub/creative-studio-react"
            element={renderRoute('hub', <HubAccessGuard><CreativeStudioReactAppPage /></HubAccessGuard>)}
          />
          <Route
            path="hub/creative-studio"
            element={renderRoute('hub', <CreativeStudioPage />)}
          />
          <Route
            path="academy/app/*"
            element={renderRoute('academy', <AcademyRealAppPage />)}
          />
          <Route
            path="hub/academy/*"
            element={renderRoute('academy', <AcademyRealAppPage />)}
          />
          <Route
            path="hub/invitar"
            element={renderRoute('hub', <ProtectedRoute><InvitarPage /></ProtectedRoute>)}
          />
          {/* Onboarding canónico ÚNICO (2026-09-23): /onboarding es el wizard del Hub
              (HubOnboardingPage). /hub/bienvenida redirige ahí (conserva query) y no duplica flujos. */}
          <Route
            path="hub/bienvenida"
            element={<RedirectTo to="/onboarding" />}
          />
        {/* Agentes de IA Responsable (Ley 31814 & Google PAIR): standalone FUERA del Layout */}
        <Route
          path="/hub/agentes"
          element={renderRoute('hub', <HubAccessGuard><AgentesHubPage /></HubAccessGuard>)}
        />
        {/* Enlaces por módulo: /hub/agentes/<slug> (entrenamiento, simulador, ...) */}
        <Route
          path="/hub/agentes/:module"
          element={renderRoute('hub', <HubAccessGuard><AgentesHubPage /></HubAccessGuard>)}
        />
        <Route
          path="hub/agentes/:module"
          element={renderRoute('hub', <HubAccessGuard><AgentesHubPage /></HubAccessGuard>)}
        />
        {/* CRM: standalone FUERA del Layout → sin navbar de marca */}
        <Route
          path="/hub/crm"
          element={renderRoute('hub', <HubAccessGuard><CRMPage /></HubAccessGuard>)}
        />
        <Route
          path="hub/crm"
          element={renderRoute('hub', <HubAccessGuard><CRMPage /></HubAccessGuard>)}
        />
        {/* Enlaces por módulo: /hub/crm/<slug> (Resumen, Leads, Pipeline, …) */}
        <Route
          path="/hub/crm/*"
          element={renderRoute('hub', <HubAccessGuard><CRMPage /></HubAccessGuard>)}
        />
        <Route
          path="hub/crm/*"
          element={renderRoute('hub', <HubAccessGuard><CRMPage /></HubAccessGuard>)}
        />
        {/* Shell canvas de referencia (ModuloModelo GP) — standalone, sin topbar ni panel derecho */}
        <Route
          path="/hub/crm-shell"
          element={renderRoute('hub', <HubAccessGuard><ModuloModeloShellPage /></HubAccessGuard>)}
        />
        <Route
          path="hub/crm-shell"
          element={renderRoute('hub', <HubAccessGuard><ModuloModeloShellPage /></HubAccessGuard>)}
        />
        {/* Hub Panel portada (carcasa CRM, sin navbar/footer públicos) */}
          <Route
            path="hub/panel/*"
            element={renderRoute('hub', <HubAccessGuard><HubPanelPage /></HubAccessGuard>)}
          />
        {/* Tienda multi-tenant (15-qaway-tienda): storefront pública standalone */}
        <Route path="/tienda" element={<Navigate to="/tienda/demo" replace />} />
        <Route path="/tienda/*" element={<RouteSuspense><QawayTiendaApp /></RouteSuspense>} />

        {/* Bootcamp "Cero a Despliegue" (4-academy/3-bootcamp).
            App autocontenida con diseño oscuro propio: se sirve sin navbar ni
            footer públicos, igual que /epc y /proyectos/coravet. */}
        <Route path="academy/bootcamp" element={renderRoute('academy', <BootcampLayout />)}>
          <Route index element={<BootcampHomePage />} />
          <Route path="landing" element={<BootcampLandingPage />} />
          <Route path="calculadora" element={<BootcampCalculadoraPage />} />
          <Route path="ficha-negocio" element={<BootcampFichaNegocioPage />} />
          <Route path="prompts" element={<BootcampPromptsPage />} />
          <Route path="links" element={<BootcampLinksPage />} />
          <Route path="checklist" element={<BootcampChecklistPage />} />
          <Route path="dashboard" element={<BootcampDashboardPage />} />
        </Route>

        <Route element={<Layout />}>
          {/* "/" ya no vive aqui: la home azul se monta en una ruta top-level
              porque trae su propio navbar y footer. */}
          {/* Tienda de cliente (páginas de 10-qawaylab-inventario).
              Carrito y checkout son las dos páginas de cliente y se sirven
              aquí para que lleven el navbar oficial, igual que el flujo
              original. La app de pagos antigua sigue fuera del router. */}
          <Route path="carrito" element={<Tienda><TiendaCarritoPage /></Tienda>} />
          <Route path="carrito/checkout" element={<Tienda><TiendaCheckoutPage /></Tienda>} />
          <Route path="carrito/compras" element={<Tienda><TiendaComprasPage /></Tienda>} />
          {/* Alias heredados: no rompen enlaces ya emitidos (incluida la vuelta
              de la pasarela, que trae sus parámetros en el query). */}
          <Route path="checkout" element={<RedirectTo to="/carrito/checkout" />} />
          <Route path="purchases" element={<RedirectTo to="/carrito/compras" />} />
          <Route path="hub/pagos/checkout" element={<RedirectTo to="/carrito/checkout" />} />
          <Route path="hub/pagos/purchases" element={<RedirectTo to="/carrito/compras" />} />
          <Route path="hub/pagos/*" element={<RedirectTo to="/carrito" />} />
          <Route path="hub/pagos" element={<RedirectTo to="/carrito" />} />
          {/* La portada /hub ya es azul y vive top-level (fuera de <Layout />). */}
          <Route
            path="hub/gestor-proyectos"
            element={<Navigate to="/hub/gestor_proyectos" replace />}
          />
          <Route
            path="/hub/gestor-proyectos"
            element={<Navigate to="/hub/gestor_proyectos" replace />}
          />
          <Route
            path="hub/optimizador-webp"
            element={renderPublicPathRoute('hub', '/hub/optimizador-webp', <OptimizadorWebpHubPage />)}
          />
        <Route
          path="hub/descargador-ig"
          element={renderRoute('hub', <HubAccessGuard><InstagramExtractorPage /></HubAccessGuard>)}
        />
        <Route
          path="hub/theme-studio"
          element={renderRoute('hub', <HubAccessGuard><ThemeStudioPreviewPage /></HubAccessGuard>)}
        />

          <Route path="estudio" element={renderRoute('estudio', <EstudioLayout />)}>
            <Route index element={<EstudioPage />} />
            <Route path="branding-digital" element={<BrandingDigitalPage />} />
            <Route path="contenido-visual" element={<ContenidoVisualPage />} />
            <Route path="presencia-profesional" element={<PresenciaProfesionalPage />} />
            <Route path="estrategia-digital" element={<EstudioEstrategiaDigitalPage />} />
            <Route path="consultoria" element={<ConsultoriaPage />} />
          </Route>

          <Route path="brief" element={renderRoute('brief', <BriefBrandingPage />)} />
          <Route path="formularios" element={<FormulariosShowcasePage />} />
          <Route path="formularios/diagnostico-split" element={<DiagnosticoSplitStudio />} />
          <Route path="formularios/asistente-conversacional" element={<AsistenteConversacionalHub />} />
          <Route path="formularios/typeform-fluid" element={<TypeformFluidExperience />} />
          <Route path="formularios/trello-board" element={<TrelloInteractiveBoardForm />} />
          <Route path="formularios/notion-workspace" element={<NotionInteractiveWorkspaceForm />} />
          <Route path="formularios/airbnb-card-deck" element={<AirbnbWizardCardDeck />} />
          <Route path="formularios/test-preparacion-digital" element={<TestPreparacionDigital />} />
          <Route path="formularios/diagnostico-gamificado" element={<TestPreparacionDigital />} />
          <Route path="diagnostico" element={<DiagnosticoSplitStudio />} />
          <Route path="proyectos-v2" element={renderRoute('proyectos', <ProyectosPageV2 />)} />
          <Route path="proyectos/horizonte" element={renderRoute('proyectos', <HorizontePage />)} />
          <Route path="proyectos/horizonte-real" element={renderRoute('proyectos', <HorizontePageReal />)} />
          <Route path="proyectos/horizonte-backup" element={renderRoute('proyectos', <HorizonteBackupPage />)} />

          {/* El indice /sistemas-digitales ya es azul y vive top-level (fuera de
              <Layout />). Sus 7 subpaginas siguen en naranja heredado y por eso
              permanecen aqui dentro, con el Layout clasico. */}
          <Route
            path="sistemas-digitales/automatizacion"
            element={renderRoute('sistemasDigitales', <AutomatizacionPage />)}
          />
          <Route
            path="sistemas-digitales/canales-digitales"
            element={renderRoute('sistemasDigitales', <CanalesDigitalesPage />)}
          />
          <Route
            path="sistemas-digitales/webs-y-landings"
            element={renderRoute('sistemasDigitales', <WebsYLandingsPage />)}
          />
          <Route
            path="sistemas-digitales/crm-datos-dashboards"
            element={renderRoute('sistemasDigitales', <CRMDatosDashboardsPage />)}
          />
          <Route
            path="sistemas-digitales/agentes-ia"
            element={renderRoute('sistemasDigitales', <AgentesIAPage />)}
          />
          <Route
            path="sistemas-digitales/herramientas-internas"
            element={renderRoute('sistemasDigitales', <HerramientasInternasPage />)}
          />
          <Route
            path="sistemas-digitales/estrategia-digital"
            element={renderRoute('sistemasDigitales', <SistemasEstrategiaDigitalPage />)}
          />

          <Route path="ops-ia" element={<Navigate to="/sistemas-digitales" replace />} />
          <Route
            path="ops-ia/automatizacion"
            element={<Navigate to="/sistemas-digitales/automatizacion" replace />}
          />
          <Route
            path="ops-ia-v2"
            element={<Navigate to="/sistemas-digitales/automatizacion" replace />}
          />

          <Route path="cursos" element={<Navigate to="/academy/app/cursos" replace />} />
          <Route path="cursos/:slug" element={<CoursesCanonicalRedirect />} />
          <Route path="admin" element={<Navigate to="/academy/app/admin" replace />} />
          <Route path="admin/*" element={<AdminCanonicalRedirect />} />

          <Route path="recursos" element={renderPublicPathRoute('recursos', '/recursos', <RecursosPage />)} />
          <Route path="recursos/:category" element={<PublicPathRoute routeKey="recursos" fallback="/recursos"><RecursosPage /></PublicPathRoute>} />
          <Route
            path="recursos/primeros-flujos-ia"
            element={renderPublicPathRoute('recursos', '/recursos/primeros-flujos-ia', <PrimerosFlujosIAPage />)}
          />
          <Route
            path="recursos/optimizador-webp"
            element={<Navigate to="/hub/optimizador-webp" replace />}
          />
          <Route
            path="recursos/optimizador-imagenes-webp"
            element={renderPublicPathRoute('recursos', '/recursos/optimizador-imagenes-webp', <OptimizadorImagenesWebpPage />)}
          />
          <Route
            path="recursos/ebooks/google-calendar-dominado"
            element={renderPublicPathRoute('recursos', '/recursos/ebooks/google-calendar-dominado', <EbookDigitalPage />)}
          />
          <Route
            path="recursos/:resourceType/:id"
            element={<PublicPathRoute routeKey="recursos" fallback="/recursos"><RecursoVisorPage /></PublicPathRoute>}
          />
          {/* Blog ya es azul y vive top-level: indice y detalle traen su propio
              navbar/footer. */}

          <Route path="landings" element={renderPublicPathRoute('landings', '/landings', <LandingsPage />)} />

          <Route path="rutas" element={<RutasPage />} />
        </Route>

        {/* Auth: /login y /registrarse comparten el mismo layout de marca
            (AuthShell) como ruta padre, de modo que el panel izquierdo no se
            desmonta al alternar entre ambas. */}
        <Route element={<AuthShell />}>
          <Route path="/login" element={renderRoute('auth', <LoginPage />)} />
          <Route path="/registrarse" element={renderRoute('auth', <RegisterPage />)} />
        </Route>
        <Route path="/update-password" element={renderRoute('auth', <UpdatePasswordPage />)} />
        {/* Perfil de empresa: misma carátula que el cambio de contraseña.
            No es el wizard antiguo y no incluye pagos ni invitaciones. */}
        <Route path="/completar-perfil" element={renderRoute('auth', <CompletarPerfilPage />)} />
        {/* Onboarding: standalone FUERA del Layout (sin navbar/footer de marca).
            Cada paso es una ruta (/onboarding/:paso) para que Atrás/Adelante del
            navegador y los deep-links funcionen. */}
        <Route path="/onboarding/:paso?" element={renderPublicPathRoute('onboarding', '/onboarding', <HubOnboardingPage />)} />
        <Route path="*" element={notFoundElement} />
      </Routes>
    </>
  )
}
