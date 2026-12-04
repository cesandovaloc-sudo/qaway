import { useState } from 'react'
import type { ComponentProps } from 'react'
import { IdentidadViewContent } from './views/IdentidadViewContent'

export type IdentidadViewMode = 'general'

/**
 * Orquestador del modulo identidad.
 * Deja viewMode preparado para sumar vistas sin reestructurar el modulo.
 */
export function IdentidadView(props: ComponentProps<typeof IdentidadViewContent>) {
  const [viewMode] = useState<IdentidadViewMode>('general')
  return (
    <section data-view-mode={viewMode} className="contents">
      <IdentidadViewContent {...props} />
    </section>
  )
}

export default IdentidadView
