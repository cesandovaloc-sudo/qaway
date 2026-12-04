import { useState } from 'react'
import { ViewSwitcher, type ViewOption } from '@/shared/shell'
import CotizacionesMainView from './views/CotizacionesMainView'

export type CotizacionesViewMode = 'general'

const VIEWS: ViewOption<CotizacionesViewMode>[] = [
  { id: 'general', label: 'General' },
]

/**
 * Orquestador oficial del módulo Cotizaciones.
 * Mantiene viewMode preparado y ViewSwitcher oculto mientras tenga 1 sola vista.
 */
export default function CotizacionesView() {
  const [viewMode, setViewMode] = useState<CotizacionesViewMode>('general')

  return (
    <div data-module="cotizaciones">
      <ViewSwitcher views={VIEWS} activeView={viewMode} onChange={setViewMode} />
      <CotizacionesMainView />
    </div>
  )
}
