import { useState } from 'react'
import type { ComponentProps } from 'react'
import { EstresViewContent } from './views/EstresViewContent'

export type EstresViewMode = 'general'

/**
 * Orquestador del modulo estres.
 * Deja viewMode preparado para sumar vistas sin reestructurar el modulo.
 */
export function EstresView(props: ComponentProps<typeof EstresViewContent>) {
  const [viewMode] = useState<EstresViewMode>('general')
  return (
    <section data-view-mode={viewMode} className="contents">
      <EstresViewContent {...props} />
    </section>
  )
}

export default EstresView
