import { useState } from 'react'
import { ViewSwitcher, type ViewOption } from '@/shared/shell'
import MovementsMainView from './views/MovementsMainView'

export type MovementsViewMode = 'general'

const VIEWS: ViewOption<MovementsViewMode>[] = [
  { id: 'general', label: 'General' },
]

/**
 * Orquestador oficial del módulo Movimientos.
 * Mantiene viewMode preparado y ViewSwitcher oculto mientras tenga 1 sola vista.
 */
export default function MovementsView() {
  const [viewMode, setViewMode] = useState<MovementsViewMode>('general')

  return (
    <div data-module="movements">
      <ViewSwitcher views={VIEWS} activeView={viewMode} onChange={setViewMode} />
      <MovementsMainView />
    </div>
  )
}
