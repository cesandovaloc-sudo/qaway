import { Component, useEffect, type ErrorInfo, type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { AlertTriangle } from 'lucide-react'
import { AuthProvider } from '@/contexts/AuthContext'
import { TenantProvider } from '@/contexts/TenantContext'

// Sube al inicio de la página en cada cambio de ruta (React Router no lo hace
// por defecto, lo que hacía que las páginas se abrieran con el scroll heredado
// de la anterior).
function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

interface ErrorBoundaryProps {
  children: ReactNode
}

interface ErrorBoundaryState {
  hasError: boolean
  error: Error | null
}

// Red de seguridad global: si cualquier error de render ocurre, mostramos una
// pantalla de respaldo con botón recargar en vez de una página blanca.
class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Error de aplicación:', error, errorInfo)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-surface-50 p-6 text-center">
          <span className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
            <AlertTriangle className="h-6 w-6" />
          </span>
          <h1 className="mb-2 text-lg font-bold text-surface-900">Algo salió mal</h1>
          <p className="mb-6 max-w-md text-sm text-surface-500">
            Ocurrió un error inesperado. Recarga la página para continuar.
          </p>
          {import.meta.env.DEV && this.state.error && (
            <pre className="mb-6 max-w-3xl overflow-auto rounded-lg bg-red-50 p-4 text-left text-xs text-red-700">
              {this.state.error.stack || this.state.error.message}
            </pre>
          )}
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="rounded-lg bg-[#0066ff] px-4 py-2 text-sm font-bold text-white transition hover:bg-[#0052cc]"
          >
            Recargar página
          </button>
        </div>
      )
    }
    return this.props.children
  }
}

interface AcademyProvidersProps {
  children: ReactNode
  /**
   * El Hub ya gestiona el scroll a nivel global. El modo standalone necesita
   * su propio `ScrollToTop` para igualar el comportamiento de la web principal.
   */
  scrollToTop?: boolean
}

/**
 * Providers únicos de Academy. Centralizarlos evita que el Hub y el modo
 * standalone mantengan dos `AuthProvider`/`ErrorBoundary` divergentes.
 */
export default function AcademyProviders({ children, scrollToTop = false }: AcademyProvidersProps) {
  return (
    <>
      {scrollToTop && <ScrollToTop />}
      <AuthProvider>
        <TenantProvider><ErrorBoundary>{children}</ErrorBoundary></TenantProvider>
      </AuthProvider>
    </>
  )
}
