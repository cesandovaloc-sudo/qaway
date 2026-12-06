import ErrorBoundary from '@/app/errors/ErrorBoundary'
import { AuthProvider } from '@/context/AuthContext'
import AppRouter from '@/app/router/AppRouter'

export default function App() {
  return (
    <div className="qaway-inventario-root hub-shell" style={{ minHeight: '100vh' }}>
      <ErrorBoundary>
        <AuthProvider>
          <AppRouter />
        </AuthProvider>
      </ErrorBoundary>
    </div>
  )
}
