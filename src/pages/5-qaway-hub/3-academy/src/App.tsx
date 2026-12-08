import { BrowserRouter } from 'react-router-dom'
import AcademyProviders from '@/AcademyProviders'
import AcademyRoutes from '@/AcademyRoutes'
import { ACADEMY_BASE } from '@/lib/routes'

/**
 * Entrada del modo standalone de Academy.
 *
 * El árbol de rutas y los providers viven en `AcademyRoutes`/`AcademyProviders`
 * para no divergir del entry del Hub (`AcademyAppPage.jsx`). Aquí solo se
 * envuelve con el router propio y el `basename` canónico.
 */
export default function App() {
  return (
    <BrowserRouter basename={ACADEMY_BASE}>
      <AcademyProviders scrollToTop>
        <AcademyRoutes mode="standalone" />
      </AcademyProviders>
    </BrowserRouter>
  )
}
