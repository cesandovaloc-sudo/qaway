import { useState } from 'react'
import { ViewSwitcher, type ViewOption } from '@/shared/shell'
import ConfigEnlacesMainView from './views/ConfigEnlacesMainView'

export type ConfigEnlacesViewMode = 'general'

const VIEWS: ViewOption<ConfigEnlacesViewMode>[] = [
  { id: 'general', label: 'General' },
]

/**
 * Orquestador oficial del módulo Enlaces Compartidos.
 * Mantiene viewMode preparado y ViewSwitcher oculto mientras tenga 1 sola vista.
 */
export default function ConfigEnlacesView() {
  const [viewMode, setViewMode] = useState<ConfigEnlacesViewMode>('general')

  return (
    <div data-module="config-enlaces">
      <ViewSwitcher views={VIEWS} activeView={viewMode} onChange={setViewMode} />
      <ConfigEnlacesMainView />
    </div>
  )
}
