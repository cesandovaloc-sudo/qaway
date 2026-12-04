import { useState } from 'react'
import { ViewSwitcher, type ViewOption } from '@/shared/shell'
import PedidosWebMainView from './views/PedidosWebMainView'

export type PedidosWebViewMode = 'general'

const VIEWS: ViewOption<PedidosWebViewMode>[] = [
  { id: 'general', label: 'General' },
]

/**
 * Orquestador oficial del módulo Pedidos Web.
 * Mantiene viewMode preparado y ViewSwitcher oculto mientras tenga 1 sola vista.
 */
export default function PedidosWebView() {
  const [viewMode, setViewMode] = useState<PedidosWebViewMode>('general')

  return (
    <div data-module="pedidos-web">
      <ViewSwitcher views={VIEWS} activeView={viewMode} onChange={setViewMode} />
      <PedidosWebMainView />
    </div>
  )
}
