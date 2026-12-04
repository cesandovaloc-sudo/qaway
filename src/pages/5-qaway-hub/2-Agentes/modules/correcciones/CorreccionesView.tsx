import { useState } from 'react'
import type { ComponentProps } from 'react'
import { CorreccionesViewContent } from './views/CorreccionesViewContent'

export type CorreccionesViewMode = 'general'

/**
 * Orquestador del modulo correcciones.
 * Deja viewMode preparado para sumar vistas sin reestructurar el modulo.
 */
export function CorreccionesView(props: ComponentProps<typeof CorreccionesViewContent>) {
  const [viewMode] = useState<CorreccionesViewMode>('general')
  return (
    <section data-view-mode={viewMode} className="contents">
      <CorreccionesViewContent {...props} />
    </section>
  )
}

export default CorreccionesView
