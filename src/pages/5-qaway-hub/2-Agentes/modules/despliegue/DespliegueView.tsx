import { useState } from 'react'
import type { ComponentProps } from 'react'
import { DespliegueViewContent } from './views/DespliegueViewContent'

export type DespliegueViewMode = 'general'

/**
 * Orquestador del modulo despliegue.
 * Deja viewMode preparado para sumar vistas sin reestructurar el modulo.
 */
export function DespliegueView(props: ComponentProps<typeof DespliegueViewContent>) {
  const [viewMode] = useState<DespliegueViewMode>('general')
  return (
    <section data-view-mode={viewMode} className="contents">
      <DespliegueViewContent {...props} />
    </section>
  )
}

export default DespliegueView
