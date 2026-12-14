import { useEffect, useRef, useState } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import Sidebar from '../../components/Sidebar'
import Topbar from '../../components/Topbar'
import { useClinica } from '../../clinica/context/ClinicaContext'
import { buildLoginUrl } from '../../config/routes'
import { resolveVerticalFromClinicType } from '../../config/verticals'

export interface ClinicaLayoutContext {
  isFullscreen: boolean
  toggleFullscreen: () => void
}

export default function ClinicaLayout() {
  const { session, loading, clinic } = useClinica()
  const { pathname } = useLocation()
  const mainRef = useRef<HTMLElement | null>(null)
  const [mobileOpen, setMobileOpen] = useState(false)
  const vertical = resolveVerticalFromClinicType(clinic?.clinic_type)

  // Al cambiar de módulo, el contenedor de scroll (main) es el mismo nodo del DOM,
  // por lo que su posición anterior se conserva y el módulo nuevo aparece ya scrolleado.
  // Se resetea a 0 en cada cambio de ruta para que todos los módulos abran igual.
  useEffect(() => {
    if (mainRef.current) mainRef.current.scrollTop = 0
  }, [pathname])
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)

  if (loading) {
    return (
      <div className="qw-clinica-shell min-h-dvh bg-ink flex items-center justify-center">
        <Loader2 className="w-7 h-7 text-accent animate-spin" />
      </div>
    )
  }

  if (!session) {
    return <Navigate to={buildLoginUrl(pathname)} replace />
  }

  const outletContext: ClinicaLayoutContext = {
    isFullscreen,
    toggleFullscreen: () => setIsFullscreen((v) => !v),
  }

  return (
    <div
      data-vertical={vertical}
      className="qw-clinica-shell h-dvh max-h-dvh overflow-hidden bg-ink-3/60 text-slate-900 flex"
    >
      {!isFullscreen && (
        <Sidebar
          mobileOpen={mobileOpen}
          onCloseMobile={() => setMobileOpen(false)}
          collapsed={sidebarCollapsed}
        />
      )}

      <div className="flex-1 min-w-0 h-dvh max-h-dvh overflow-hidden flex flex-col">
        {!isFullscreen && (
          <Topbar
            onOpenMobileMenu={() => setMobileOpen(true)}
            sidebarCollapsed={sidebarCollapsed}
            onToggleCollapse={() => setSidebarCollapsed((v) => !v)}
          />
        )}

        <main ref={mainRef} className="flex-1 min-w-0 overflow-y-auto overflow-x-hidden p-4 sm:p-6 [scrollbar-gutter:stable]">
          <Outlet context={outletContext} />
        </main>
      </div>
    </div>
  )
}
