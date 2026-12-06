import React, { useState } from 'react'
import { ReservasPublicView } from './views/ReservasPublicView'

type ReservasViewMode = 'publica'

export default function ReservasView() {
  const [_viewMode] = useState<ReservasViewMode>('publica')
  return <ReservasPublicView />
}
