import React, { useState } from 'react'
import { GestionReservaView } from './views/GestionReservaView'

type GestionViewMode = 'detalle'

export default function GestionView() {
  const [_viewMode] = useState<GestionViewMode>('detalle')
  return (
    <div className="min-h-[100dvh] bg-page flex items-center justify-center p-6 text-main">
      <GestionReservaView />
    </div>
  )
}
