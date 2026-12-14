import { useState } from 'react'
import CitasListaView from './views/CitasListaView'

export type CitasViewMode = 'lista'

export default function CitasView() {
  const [viewMode] = useState<CitasViewMode>('lista')
  if (viewMode === 'lista') return <CitasListaView />
  return <CitasListaView />
}
