import { useState } from 'react'
import { ViewSwitcher, type ViewOption } from '@/shared/shell'
import ComprasPanelMainView from './views/ComprasPanelMainView'

export type ComprasPanelViewMode = 'general'

const VIEWS: ViewOption<ComprasPanelViewMode>[] = [
  { id: 'general', label: 'General' },
]

/**
 * Orquestador oficial del módulo Compras (Diseño).
 * Mantiene viewMode preparado y ViewSwitcher oculto mientras tenga 1 sola vista.
 */
export default function ComprasPanelView() {
  const [viewMode, setViewMode] = useState<ComprasPanelViewMode>('general')

  return (
    <div data-module="compras-panel">
      <ViewSwitcher views={VIEWS} activeView={viewMode} onChange={setViewMode} />
      <ComprasPanelMainView />
    </div>
  )
}
