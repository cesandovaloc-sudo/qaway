import AcademyProviders from './src/AcademyProviders'
import AcademyRoutes from './src/AcademyRoutes'
import './src/shared/styles/academy.css'

/**
 * Entrada de Academy dentro del Hub.
 *
 * El router lo provee la web principal (`AppRouter.jsx`), por eso aquí no se
 * monta `BrowserRouter`. El árbol de rutas y los providers son los mismos que
 * usa el modo standalone (`src/App.tsx`).
 */
export default function AcademyAppPage() {
  return (
    <div className="academy-app-root min-h-screen">
      <AcademyProviders>
        <AcademyRoutes mode="hub" />
      </AcademyProviders>
    </div>
  )
}
