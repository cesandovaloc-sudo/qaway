import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { EngineProvider } from '../services/EngineProvider'
import { Sidebar } from '../shared/layout/Sidebar'
import { PageHeading, Topbar } from '../shared/layout/Topbar'
import DashboardPage from '../modules/dashboard/DashboardPage'
import ManualsPage from '../modules/manuals/ManualsPage'
import FlowsPage from '../modules/flows/FlowsPage'
import CapturesPage from '../modules/captures/CapturesPage'
import VideosPage from '../modules/videos/VideosPage'
import TemplatesPage from '../modules/templates/TemplatesPage'
import SettingsPage from '../modules/settings/SettingsPage'

const TITLES = {
  inicio: ['Generador de Instructivos Visuales', 'Captura, documenta y genera manuales y tutoriales de tus aplicaciones, de forma automática y actualizable.'],
  manuales: ['Manuales', 'Administra los instructivos generados para tus aplicaciones.'],
  flujos: ['Flujos y pasos', 'Define procedimientos reproducibles y sus acciones de navegador.'],
  capturas: ['Capturas', 'Consulta y organiza las evidencias visuales de cada procedimiento.'],
  videos: ['Videos', 'Gestiona grabaciones y tutoriales de uso.'],
  plantillas: ['Plantillas', 'Configura formatos reutilizables para tus documentos.'],
  configuracion: ['Configuración', 'Administra los motores locales y las preferencias de generación.'],
}

function Router() {
  const location = useLocation()
  const slug = location.pathname.split('/').filter(Boolean).pop() || 'inicio'
  const current = TITLES[slug] || TITLES.inicio
  return (
    <>
      <Topbar />
      <PageHeading title={current[0]} description={current[1]} />
      <div className="qvd-content">
        <Routes>
          <Route path="inicio" element={<DashboardPage />} />
          <Route path="manuales" element={<ManualsPage />} />
          <Route path="flujos" element={<FlowsPage />} />
          <Route path="capturas" element={<CapturesPage />} />
          <Route path="videos" element={<VideosPage />} />
          <Route path="plantillas" element={<TemplatesPage />} />
          <Route path="configuracion" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="inicio" replace />} />
        </Routes>
      </div>
    </>
  )
}

export default function App() {
  return (
    <div className="qvd-app">
      <EngineProvider>
        <Sidebar />
        <main className="qvd-main">
          <Router />
        </main>
      </EngineProvider>
    </div>
  )
}
