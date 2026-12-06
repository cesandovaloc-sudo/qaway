import { useState } from 'react'
import { ViewSwitcher, type ViewOption } from '@/shared/shell'
import RegistroVentasMainView from './views/RegistroVentasMainView'

export type RegistroVentasViewMode = 'general'

const VIEWS: ViewOption<RegistroVentasViewMode>[] = [
  { id: 'general', label: 'General' },
]

/**
 * Orquestador oficial del módulo Registro de Ventas.
 * Mantiene viewMode preparado y ViewSwitcher oculto mientras tenga 1 sola vista.
 */
export default function RegistroVentasView() {
  const [viewMode, setViewMode] = useState<RegistroVentasViewMode>('general')

  return (
    <div data-module="registro-ventas">
      <ViewSwitcher views={VIEWS} activeView={viewMode} onChange={setViewMode} />
      <RegistroVentasMainView />
    </div>
  )
}
