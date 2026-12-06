import { useState } from 'react'
import { ViewSwitcher, type ViewOption } from '@/shared/shell'
import CapturaMainView from './views/CapturaMainView'

export type CapturaViewMode = 'general'

const VIEWS: ViewOption<CapturaViewMode>[] = [
  { id: 'general', label: 'General' },
]

/**
 * Orquestador oficial del módulo Captura IA.
 * Mantiene viewMode preparado y ViewSwitcher oculto mientras tenga 1 sola vista.
 */
export default function CapturaView() {
  const [viewMode, setViewMode] = useState<CapturaViewMode>('general')

  return (
    <div data-module="captura">
      <ViewSwitcher views={VIEWS} activeView={viewMode} onChange={setViewMode} />
      <CapturaMainView />
    </div>
  )
}
