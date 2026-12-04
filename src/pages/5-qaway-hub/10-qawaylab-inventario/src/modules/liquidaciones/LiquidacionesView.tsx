import { useState } from 'react'
import { ViewSwitcher, type ViewOption } from '@/shared/shell'
import LiquidacionesMainView from './views/LiquidacionesMainView'

export type LiquidacionesViewMode = 'general'

const VIEWS: ViewOption<LiquidacionesViewMode>[] = [
  { id: 'general', label: 'General' },
]

/**
 * Orquestador oficial del módulo Liquidaciones.
 * Mantiene viewMode preparado y ViewSwitcher oculto mientras tenga 1 sola vista.
 */
export default function LiquidacionesView() {
  const [viewMode, setViewMode] = useState<LiquidacionesViewMode>('general')

  return (
    <div data-module="liquidaciones">
      <ViewSwitcher views={VIEWS} activeView={viewMode} onChange={setViewMode} />
      <LiquidacionesMainView />
    </div>
  )
}
