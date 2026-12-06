import { useState } from 'react'
import { ViewSwitcher, type ViewOption } from '@/shared/shell'
import ProveedoresMainView from './views/ProveedoresMainView'

export type ProveedoresViewMode = 'general'

const VIEWS: ViewOption<ProveedoresViewMode>[] = [
  { id: 'general', label: 'General' },
]

/**
 * Orquestador oficial del módulo Proveedores.
 * Mantiene viewMode preparado y ViewSwitcher oculto mientras tenga 1 sola vista.
 */
export default function ProveedoresView() {
  const [viewMode, setViewMode] = useState<ProveedoresViewMode>('general')

  return (
    <div data-module="proveedores">
      <ViewSwitcher views={VIEWS} activeView={viewMode} onChange={setViewMode} />
      <ProveedoresMainView />
    </div>
  )
}
