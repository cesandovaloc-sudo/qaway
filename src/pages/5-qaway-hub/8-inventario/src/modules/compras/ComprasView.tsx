import { useState } from 'react'
import { ViewSwitcher, type ViewOption } from '@/shared/shell'
import ComprasMainView from './views/ComprasMainView'

export type ComprasViewMode = 'general'

const VIEWS: ViewOption<ComprasViewMode>[] = [
  { id: 'general', label: 'General' },
]

/**
 * Orquestador oficial del módulo Compras.
 * Mantiene viewMode preparado y ViewSwitcher oculto mientras tenga 1 sola vista.
 */
export default function ComprasView() {
  const [viewMode, setViewMode] = useState<ComprasViewMode>('general')

  return (
    <div data-module="compras">
      <ViewSwitcher views={VIEWS} activeView={viewMode} onChange={setViewMode} />
      <ComprasMainView />
    </div>
  )
}
