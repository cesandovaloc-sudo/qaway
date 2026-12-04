import { useState } from 'react'
import type { ComponentProps } from 'react'
import { EntrenamientoVivoViewContent } from './views/EntrenamientoVivoViewContent'

export type EntrenamientoVivoViewMode = 'general'

/**
 * Orquestador del modulo entrenamiento-vivo.
 * Deja viewMode preparado para sumar vistas sin reestructurar el modulo.
 */
export function EntrenamientoVivoView(props: ComponentProps<typeof EntrenamientoVivoViewContent>) {
  const [viewMode] = useState<EntrenamientoVivoViewMode>('general')
  return (
    <section data-view-mode={viewMode} className="contents">
      <EntrenamientoVivoViewContent {...props} />
    </section>
  )
}

export default EntrenamientoVivoView
