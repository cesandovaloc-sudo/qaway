import { useState } from 'react'
import { ViewSwitcher, type ViewOption } from '@/shared/shell'
import PuntoDeVentaMainView from './views/PuntoDeVentaMainView'

export type PuntoDeVentaViewMode = 'general'

const VIEWS: ViewOption<PuntoDeVentaViewMode>[] = [
  { id: 'general', label: 'General' },
]

/**
 * Orquestador oficial del módulo Punto de Venta.
 * Mantiene viewMode preparado y ViewSwitcher oculto mientras tenga 1 sola vista.
 */
export default function PuntoDeVentaView() {
  const [viewMode, setViewMode] = useState<PuntoDeVentaViewMode>('general')

  return (
    <div data-module="punto-de-venta">
      <ViewSwitcher views={VIEWS} activeView={viewMode} onChange={setViewMode} />
      <PuntoDeVentaMainView />
    </div>
  )
}
