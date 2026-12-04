import { useState } from 'react'
import { ViewSwitcher, type ViewOption } from '@/shared/shell'
import DashboardMainView from './views/DashboardMainView'

export type DashboardViewMode = 'general'

const VIEWS: ViewOption<DashboardViewMode>[] = [
  { id: 'general', label: 'General' },
]

/**
 * Orquestador oficial del módulo Resumen.
 * Mantiene viewMode preparado y ViewSwitcher oculto mientras tenga 1 sola vista.
 */
export default function DashboardView() {
  const [viewMode, setViewMode] = useState<DashboardViewMode>('general')

  return (
    <div data-module="dashboard">
      <ViewSwitcher views={VIEWS} activeView={viewMode} onChange={setViewMode} />
      <DashboardMainView />
    </div>
  )
}
