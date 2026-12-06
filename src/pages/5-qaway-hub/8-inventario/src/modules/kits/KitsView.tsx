import { useState } from 'react'
import { ViewSwitcher, type ViewOption } from '@/shared/shell'
import KitsMainView from './views/KitsMainView'

export type KitsViewMode = 'general'

const VIEWS: ViewOption<KitsViewMode>[] = [
  { id: 'general', label: 'General' },
]

/**
 * Orquestador oficial del módulo Kits.
 * Mantiene viewMode preparado y ViewSwitcher oculto mientras tenga 1 sola vista.
 */
export default function KitsView() {
  const [viewMode, setViewMode] = useState<KitsViewMode>('general')

  return (
    <div data-module="kits">
      <ViewSwitcher views={VIEWS} activeView={viewMode} onChange={setViewMode} />
      <KitsMainView />
    </div>
  )
}
