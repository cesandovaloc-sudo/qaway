import { useState } from 'react'
import { ViewSwitcher, type ViewOption } from '@/shared/shell'
import ProductsMainView from './views/ProductsMainView'

export type ProductsViewMode = 'general'

const VIEWS: ViewOption<ProductsViewMode>[] = [
  { id: 'general', label: 'General' },
]

/**
 * Orquestador oficial del módulo Productos.
 * Mantiene viewMode preparado y ViewSwitcher oculto mientras tenga 1 sola vista.
 */
export default function ProductsView() {
  const [viewMode, setViewMode] = useState<ProductsViewMode>('general')

  return (
    <div data-module="products">
      <ViewSwitcher views={VIEWS} activeView={viewMode} onChange={setViewMode} />
      <ProductsMainView />
    </div>
  )
}
