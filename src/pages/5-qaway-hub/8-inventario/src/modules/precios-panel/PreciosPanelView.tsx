import { useState } from 'react'
import { ViewSwitcher, type ViewOption } from '@/shared/shell'
import PreciosPanelMainView from './views/PreciosPanelMainView'

export type PreciosPanelViewMode = 'general'

const VIEWS: ViewOption<PreciosPanelViewMode>[] = [
  { id: 'general', label: 'General' },
]

/**
 * Orquestador oficial del módulo Precios (Diseño).
 * Mantiene viewMode preparado y ViewSwitcher oculto mientras tenga 1 sola vista.
 */
export default function PreciosPanelView() {
  const [viewMode, setViewMode] = useState<PreciosPanelViewMode>('general')

  return (
    <div data-module="precios-panel">
      <ViewSwitcher views={VIEWS} activeView={viewMode} onChange={setViewMode} />
      <PreciosPanelMainView />
    </div>
  )
}
