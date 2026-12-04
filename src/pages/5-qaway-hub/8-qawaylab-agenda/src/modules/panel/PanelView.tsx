import React, { useState } from 'react'
import { PanelAdminView } from './views/PanelAdminView'

type PanelViewMode = 'admin'

export default function PanelView() {
  const [_viewMode] = useState<PanelViewMode>('admin')
  return <PanelAdminView />
}
