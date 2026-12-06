import { useState } from 'react'
import { ViewSwitcher, type ViewOption } from '@/shared/shell'
import PromocionesMainView from './views/PromocionesMainView'

export type PromocionesViewMode = 'general'

const VIEWS: ViewOption<PromocionesViewMode>[] = [
  { id: 'general', label: 'General' },
]

/**
 * Orquestador oficial del módulo Campañas.
 * Mantiene viewMode preparado y ViewSwitcher oculto mientras tenga 1 sola vista.
 */
export default function PromocionesView() {
  const [viewMode, setViewMode] = useState<PromocionesViewMode>('general')

  return (
    <div data-module="promociones">
      <ViewSwitcher views={VIEWS} activeView={viewMode} onChange={setViewMode} />
      <PromocionesMainView />
    </div>
  )
}
