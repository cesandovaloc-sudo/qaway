import { useState } from 'react'
import { ViewSwitcher, type ViewOption } from '@/shared/shell'
import GastosMainView from './views/GastosMainView'

export type GastosViewMode = 'general'

const VIEWS: ViewOption<GastosViewMode>[] = [
  { id: 'general', label: 'General' },
]

/**
 * Orquestador oficial del módulo Gastos.
 * Mantiene viewMode preparado y ViewSwitcher oculto mientras tenga 1 sola vista.
 */
export default function GastosView() {
  const [viewMode, setViewMode] = useState<GastosViewMode>('general')

  return (
    <div data-module="gastos">
      <ViewSwitcher views={VIEWS} activeView={viewMode} onChange={setViewMode} />
      <GastosMainView />
    </div>
  )
}
