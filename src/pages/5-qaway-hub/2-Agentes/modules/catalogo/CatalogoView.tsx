import { useState } from 'react'
import type { ComponentProps } from 'react'
import { CatalogoViewContent } from './views/CatalogoViewContent'

export type CatalogoViewMode = 'general'

/**
 * Orquestador del modulo catalogo.
 * Deja viewMode preparado para sumar vistas sin reestructurar el modulo.
 */
export function CatalogoView(props: ComponentProps<typeof CatalogoViewContent>) {
  const [viewMode] = useState<CatalogoViewMode>('general')
  return (
    <section data-view-mode={viewMode} className="contents">
      <CatalogoViewContent {...props} />
    </section>
  )
}

export default CatalogoView
