import { Link, Outlet, useLocation } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'

/**
 * Carcasa del Bootcamp "Cero a Despliegue".
 *
 * Las 7 herramientas del bootcamp se diseñaron como app standalone (fondo
 * oscuro, sin navbar ni footer públicos), por eso viven fuera del `<Layout />`
 * igual que las demás apps autocontenidas (`/epc`, `/proyectos/coravet`).
 * Esta carcasa solo aporta el botón de volver al índice del bootcamp.
 */
export default function BootcampLayout() {
  const { pathname } = useLocation()
  const isHome = pathname === '/academy/bootcamp' || pathname === '/academy/bootcamp/'

  return (
    <div className="min-h-screen bg-qaway-dark">
      {!isHome && (
        <Link
          to="/academy/bootcamp"
          className="fixed bottom-6 left-6 z-50 inline-flex items-center gap-2 rounded-xl border border-qaway-dark-4 bg-qaway-dark-2/95 px-4 py-2 text-sm font-bold text-qaway-muted-light shadow-lg backdrop-blur transition-all hover:border-qaway-accent/50 hover:text-white"
        >
          <ArrowLeft size={16} />
          Volver al bootcamp
        </Link>
      )}
      <Outlet />
    </div>
  )
}
