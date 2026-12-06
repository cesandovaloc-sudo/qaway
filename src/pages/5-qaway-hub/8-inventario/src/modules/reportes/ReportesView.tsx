import { useState } from 'react'
import { ViewSwitcher, type ViewOption } from '@/shared/shell'
import ReportesMainView from './views/ReportesMainView'

export type ReportesViewMode = 'general'

const VIEWS: ViewOption<ReportesViewMode>[] = [
  { id: 'general', label: 'General' },
]

/**
 * Orquestador oficial del módulo Reportes.
 * Mantiene viewMode preparado y ViewSwitcher oculto mientras tenga 1 sola vista.
 */
export default function ReportesView() {
  const [viewMode, setViewMode] = useState<ReportesViewMode>('general')

  return (
    <div data-module="reportes">
      <ViewSwitcher views={VIEWS} activeView={viewMode} onChange={setViewMode} />
      <ReportesMainView />
    </div>
  )
}
