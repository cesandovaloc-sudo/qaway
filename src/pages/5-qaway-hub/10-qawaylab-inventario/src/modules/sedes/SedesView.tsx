import { useState } from 'react'
import { ViewSwitcher, type ViewOption } from '@/shared/shell'
import SedesMainView from './views/SedesMainView'

export type SedesViewMode = 'general'

const VIEWS: ViewOption<SedesViewMode>[] = [
  { id: 'general', label: 'General' },
]

/**
 * Orquestador oficial del módulo Sedes.
 * Mantiene viewMode preparado y ViewSwitcher oculto mientras tenga 1 sola vista.
 */
export default function SedesView() {
  const [viewMode, setViewMode] = useState<SedesViewMode>('general')

  return (
    <div data-module="sedes">
      <ViewSwitcher views={VIEWS} activeView={viewMode} onChange={setViewMode} />
      <SedesMainView />
    </div>
  )
}
