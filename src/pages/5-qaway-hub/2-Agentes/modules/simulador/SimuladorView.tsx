import { useState } from 'react'
import type { ComponentProps } from 'react'
import { SimuladorViewContent } from './views/SimuladorViewContent'

export type SimuladorViewMode = 'general'

/**
 * Orquestador del modulo simulador.
 * Deja viewMode preparado para sumar vistas sin reestructurar el modulo.
 */
export function SimuladorView(props: ComponentProps<typeof SimuladorViewContent>) {
  const [viewMode] = useState<SimuladorViewMode>('general')
  return (
    <section data-view-mode={viewMode} className="contents">
      <SimuladorViewContent {...props} />
    </section>
  )
}

export default SimuladorView
