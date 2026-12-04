import { useState } from 'react'
import { ViewSwitcher, type ViewOption } from '@/shared/shell'
import ContabilidadMainView from './views/ContabilidadMainView'

export type ContabilidadViewMode = 'general'

const VIEWS: ViewOption<ContabilidadViewMode>[] = [
  { id: 'general', label: 'General' },
]

/**
 * Orquestador oficial del módulo Contabilidad.
 * Mantiene viewMode preparado y ViewSwitcher oculto mientras tenga 1 sola vista.
 */
export default function ContabilidadView() {
  const [viewMode, setViewMode] = useState<ContabilidadViewMode>('general')

  return (
    <div data-module="contabilidad">
      <ViewSwitcher views={VIEWS} activeView={viewMode} onChange={setViewMode} />
      <ContabilidadMainView />
    </div>
  )
}
