import { useState } from 'react'
import { ViewSwitcher, type ViewOption } from '@/shared/shell'
import CatalogosMainView from './views/CatalogosMainView'

export type CatalogosViewMode = 'general'

const VIEWS: ViewOption<CatalogosViewMode>[] = [
  { id: 'general', label: 'General' },
]

/**
 * Orquestador oficial del módulo Catálogos.
 * Mantiene viewMode preparado y ViewSwitcher oculto mientras tenga 1 sola vista.
 */
export default function CatalogosView() {
  const [viewMode, setViewMode] = useState<CatalogosViewMode>('general')

  return (
    <div data-module="catalogos">
      <ViewSwitcher views={VIEWS} activeView={viewMode} onChange={setViewMode} />
      <CatalogosMainView />
    </div>
  )
}
