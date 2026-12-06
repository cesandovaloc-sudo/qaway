import { useState } from 'react'
import VacunasListaView from './views/VacunasListaView'

export type VacunasViewMode = 'lista'

export default function VacunasView() {
  const [viewMode, setViewMode] = useState<VacunasViewMode>('lista')
  void setViewMode

  if (viewMode === 'lista') return <VacunasListaView />
  return <VacunasListaView />
}
