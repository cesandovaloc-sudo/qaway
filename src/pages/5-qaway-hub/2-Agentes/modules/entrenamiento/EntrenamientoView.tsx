import { useState } from 'react'
import type { ComponentProps } from 'react'
import { EntrenamientoViewContent } from './views/EntrenamientoViewContent'

export type EntrenamientoViewMode = 'general'

/**
 * Orquestador del modulo entrenamiento.
 * Deja viewMode preparado para sumar vistas sin reestructurar el modulo.
 */
export function EntrenamientoView(props: ComponentProps<typeof EntrenamientoViewContent>) {
  const [viewMode] = useState<EntrenamientoViewMode>('general')
  return (
    <section data-view-mode={viewMode} className="contents">
      <EntrenamientoViewContent {...props} />
    </section>
  )
}

export default EntrenamientoView
