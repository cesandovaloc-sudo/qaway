import { useState } from 'react'
import CobrosListaView from './views/CobrosListaView'

export type CobrosViewMode = 'lista'

export default function CobrosView() {
  const [viewMode] = useState<CobrosViewMode>('lista')
  if (viewMode === 'lista') return <CobrosListaView />
  return <CobrosListaView />
}
