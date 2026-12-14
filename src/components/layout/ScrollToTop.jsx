import { useLayoutEffect } from 'react'
import { useLocation } from 'react-router-dom'

export default function ScrollToTop() {
  const { pathname } = useLocation()

  useLayoutEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual'
    }
    // Las apps con scroll interno (clínica) gestionan su propio reset de scroll
    // en su shell; aquí no se toca la ventana para no generar saltos.
    if (pathname.startsWith('/hub/clinica')) return
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
  }, [pathname])

  return null
}