import { useState } from 'react'
import { ViewSwitcher, type ViewOption } from '@/shared/shell'
import PaquetesMainView from './views/PaquetesMainView'

export type PaquetesViewMode = 'general'

const VIEWS: ViewOption<PaquetesViewMode>[] = [
  { id: 'general', label: 'General' },
]

/**
 * Orquestador oficial del módulo Paquetes.
 * Mantiene viewMode preparado y ViewSwitcher oculto mientras tenga 1 sola vista.
 */
export default function PaquetesView() {
  const [viewMode, setViewMode] = useState<PaquetesViewMode>('general')

  return (
    <div data-module="paquetes">
      <ViewSwitcher views={VIEWS} activeView={viewMode} onChange={setViewMode} />
      <PaquetesMainView />
    </div>
  )
}
