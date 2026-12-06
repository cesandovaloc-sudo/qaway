import { useState } from 'react'
import { ViewSwitcher, type ViewOption } from '@/shared/shell'
import OrdenesCompraMainView from './views/OrdenesCompraMainView'

export type OrdenesCompraViewMode = 'general'

const VIEWS: ViewOption<OrdenesCompraViewMode>[] = [
  { id: 'general', label: 'General' },
]

/**
 * Orquestador oficial del módulo Órdenes de Compra.
 * Mantiene viewMode preparado y ViewSwitcher oculto mientras tenga 1 sola vista.
 */
export default function OrdenesCompraView() {
  const [viewMode, setViewMode] = useState<OrdenesCompraViewMode>('general')

  return (
    <div data-module="ordenes-compra">
      <ViewSwitcher views={VIEWS} activeView={viewMode} onChange={setViewMode} />
      <OrdenesCompraMainView />
    </div>
  )
}
