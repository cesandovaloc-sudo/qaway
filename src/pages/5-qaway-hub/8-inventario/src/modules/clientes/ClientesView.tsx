import { useState } from 'react'
import { ViewSwitcher, type ViewOption } from '@/shared/shell'
import ClientesMainView from './views/ClientesMainView'

export type ClientesViewMode = 'general'

const VIEWS: ViewOption<ClientesViewMode>[] = [
  { id: 'general', label: 'General' },
]

/**
 * Orquestador oficial del módulo Clientes.
 * Mantiene viewMode preparado y ViewSwitcher oculto mientras tenga 1 sola vista.
 */
export default function ClientesView() {
  const [viewMode, setViewMode] = useState<ClientesViewMode>('general')

  return (
    <div data-module="clientes">
      <ViewSwitcher views={VIEWS} activeView={viewMode} onChange={setViewMode} />
      <ClientesMainView />
    </div>
  )
}
