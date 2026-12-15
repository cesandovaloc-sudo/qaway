import { useState } from 'react'
import { ViewSwitcher, type ViewOption } from '@/shared/shell'
import CategoriesMainView from './views/CategoriesMainView'

export type CategoriesViewMode = 'general'

const VIEWS: ViewOption<CategoriesViewMode>[] = [
  { id: 'general', label: 'General' },
]

/**
 * Orquestador oficial del módulo Categorías.
 * Mantiene viewMode preparado y ViewSwitcher oculto mientras tenga 1 sola vista.
 */
export default function CategoriesView() {
  const [viewMode, setViewMode] = useState<CategoriesViewMode>('general')

  return (
    <div data-module="inv_categories_c">
      <ViewSwitcher views={VIEWS} activeView={viewMode} onChange={setViewMode} />
      <CategoriesMainView />
    </div>
  )
}
