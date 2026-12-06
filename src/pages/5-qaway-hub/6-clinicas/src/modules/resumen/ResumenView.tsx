import { useState } from 'react'
import ResumenDashboardView from './views/ResumenDashboardView'

export type ResumenViewMode = 'dashboard'

export default function ResumenView() {
  const [viewMode, setViewMode] = useState<ResumenViewMode>('dashboard')

  void setViewMode

  if (viewMode === 'dashboard') {
    return <ResumenDashboardView />
  }

  return <ResumenDashboardView />
}
