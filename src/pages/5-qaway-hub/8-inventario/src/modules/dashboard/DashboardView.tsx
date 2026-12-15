import DashboardMainView from './views/DashboardMainView'

export type DashboardViewMode = 'general'

/**
 * Orquestador oficial del módulo Resumen.
 * Delega WorkspaceShell y ModuleHeader a DashboardPage para evitar doble shell/header.
 */
export default function DashboardView() {
  return (
    <div data-module="dashboard">
      <DashboardMainView />
    </div>
  )
}
