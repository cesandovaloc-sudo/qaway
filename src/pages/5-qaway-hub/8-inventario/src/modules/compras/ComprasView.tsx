import ComprasMainView from './views/ComprasMainView'

export type ComprasViewMode = 'general'

/**
 * Orquestador oficial del módulo Compras.
 * Delega WorkspaceShell y ModuleHeader a PurchaseOrdersPage para evitar doble shell/header.
 */
export default function ComprasView() {
  return (
    <div data-module="compras">
      <ComprasMainView />
    </div>
  )
}
