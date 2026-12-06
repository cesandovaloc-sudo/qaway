import { useState } from 'react'
import { ViewSwitcher, type ViewOption } from '@/shared/shell'
import PedidosMainView from './views/PedidosMainView'

export type PedidosViewMode = 'general'

const VIEWS: ViewOption<PedidosViewMode>[] = [
  { id: 'general', label: 'General' },
]

/**
 * Orquestador oficial del módulo Pedidos.
 * Mantiene viewMode preparado y ViewSwitcher oculto mientras tenga 1 sola vista.
 */
export default function PedidosView() {
  const [viewMode, setViewMode] = useState<PedidosViewMode>('general')

  return (
    <div data-module="pedidos">
      <ViewSwitcher views={VIEWS} activeView={viewMode} onChange={setViewMode} />
      <PedidosMainView />
    </div>
  )
}
