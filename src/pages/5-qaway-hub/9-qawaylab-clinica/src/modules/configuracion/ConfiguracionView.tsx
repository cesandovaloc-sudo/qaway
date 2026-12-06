import { useState } from 'react'
import ConfiguracionGeneralView from './views/ConfiguracionGeneralView'

export type ConfiguracionViewMode = 'general'

export default function ConfiguracionView() {
  const [viewMode, setViewMode] = useState<ConfiguracionViewMode>('general')
  void setViewMode

  if (viewMode === 'general') return <ConfiguracionGeneralView />
  return <ConfiguracionGeneralView />
}
