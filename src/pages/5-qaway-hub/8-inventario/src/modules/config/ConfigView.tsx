import { useState } from 'react'
import { ViewSwitcher, type ViewOption } from '@/shared/shell'
import ConfigMainView from './views/ConfigMainView'

export type ConfigViewMode = 'general'

const VIEWS: ViewOption<ConfigViewMode>[] = [
  { id: 'general', label: 'General' },
]

/**
 * Orquestador oficial del módulo Configuración.
 * Mantiene viewMode preparado y ViewSwitcher oculto mientras tenga 1 sola vista.
 */
export default function ConfigView() {
  const [viewMode, setViewMode] = useState<ConfigViewMode>('general')

  return (
    <div data-module="config">
      <ViewSwitcher views={VIEWS} activeView={viewMode} onChange={setViewMode} />
      <ConfigMainView />
    </div>
  )
}
