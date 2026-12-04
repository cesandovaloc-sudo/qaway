import { useState } from 'react'
import { ViewSwitcher, type ViewOption } from '@/shared/shell'
import PreciosMainView from './views/PreciosMainView'

export type PreciosViewMode = 'general'

const VIEWS: ViewOption<PreciosViewMode>[] = [
  { id: 'general', label: 'General' },
]

/**
 * Orquestador oficial del módulo Precios.
 * Mantiene viewMode preparado y ViewSwitcher oculto mientras tenga 1 sola vista.
 */
export default function PreciosView() {
  const [viewMode, setViewMode] = useState<PreciosViewMode>('general')

  return (
    <div data-module="precios">
      <ViewSwitcher views={VIEWS} activeView={viewMode} onChange={setViewMode} />
      <PreciosMainView />
    </div>
  )
}
