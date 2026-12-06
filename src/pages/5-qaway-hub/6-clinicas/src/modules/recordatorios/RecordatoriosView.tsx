import { useState } from 'react'
import RecordatoriosListaView from './views/RecordatoriosListaView'

export type RecordatoriosViewMode = 'lista'

export default function RecordatoriosView() {
  const [viewMode, setViewMode] = useState<RecordatoriosViewMode>('lista')
  void setViewMode

  if (viewMode === 'lista') return <RecordatoriosListaView />
  return <RecordatoriosListaView />
}
