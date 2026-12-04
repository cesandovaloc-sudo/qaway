import { useState } from 'react'
import type { ComponentProps } from 'react'
import { DashboardViewContent } from './views/DashboardViewContent'

export type DashboardViewMode = 'general'

/**
 * Orquestador del modulo dashboard.
 * Deja viewMode preparado para sumar vistas sin reestructurar el modulo.
 */
export function DashboardView(props: ComponentProps<typeof DashboardViewContent>) {
  const [viewMode] = useState<DashboardViewMode>('general')
  return (
    <section data-view-mode={viewMode} className="contents">
      <DashboardViewContent {...props} />
    </section>
  )
}

export default DashboardView
