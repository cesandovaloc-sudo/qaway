import { useState } from 'react'
import { ViewSwitcher, type ViewOption } from '@/shared/shell'
import CajaMainView from './views/CajaMainView'

export type CajaViewMode = 'general'

const VIEWS: ViewOption<CajaViewMode>[] = [
  { id: 'general', label: 'General' },
]

/**
 * Orquestador oficial del módulo Caja Chica.
 * Mantiene viewMode preparado y ViewSwitcher oculto mientras tenga 1 sola vista.
 */
export default function CajaView() {
  const [viewMode, setViewMode] = useState<CajaViewMode>('general')

  return (
    <div data-module="caja">
      <ViewSwitcher views={VIEWS} activeView={viewMode} onChange={setViewMode} />
      <CajaMainView />
    </div>
  )
}
