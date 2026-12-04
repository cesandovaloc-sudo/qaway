import { useState } from 'react'
import { ViewSwitcher, type ViewOption } from '@/shared/shell'
import VentasMainView from './views/VentasMainView'

export type VentasViewMode = 'general'

const VIEWS: ViewOption<VentasViewMode>[] = [
  { id: 'general', label: 'General' },
]

/**
 * Orquestador oficial del módulo Ventas.
 * Mantiene viewMode preparado y ViewSwitcher oculto mientras tenga 1 sola vista.
 */
export default function VentasView() {
  const [viewMode, setViewMode] = useState<VentasViewMode>('general')

  return (
    <div data-module="ventas">
      <ViewSwitcher views={VIEWS} activeView={viewMode} onChange={setViewMode} />
      <VentasMainView />
    </div>
  )
}
