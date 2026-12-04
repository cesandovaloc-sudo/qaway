import { useState } from 'react'
import type { ComponentProps } from 'react'
import { VozViewContent } from './views/VozViewContent'

export type VozViewMode = 'general'

/**
 * Orquestador del modulo voz.
 * Deja viewMode preparado para sumar vistas sin reestructurar el modulo.
 */
export function VozView(props: ComponentProps<typeof VozViewContent>) {
  const [viewMode] = useState<VozViewMode>('general')
  return (
    <section data-view-mode={viewMode} className="contents">
      <VozViewContent {...props} />
    </section>
  )
}

export default VozView
