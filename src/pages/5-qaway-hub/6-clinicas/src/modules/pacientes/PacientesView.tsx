import { useState } from 'react'
import PacientesListaView from './views/PacientesListaView'

export type PacientesViewMode = 'lista'

export default function PacientesView() {
  const [viewMode, setViewMode] = useState<PacientesViewMode>('lista')

  void setViewMode

  if (viewMode === 'lista') {
    return <PacientesListaView />
  }

  return <PacientesListaView />
}
