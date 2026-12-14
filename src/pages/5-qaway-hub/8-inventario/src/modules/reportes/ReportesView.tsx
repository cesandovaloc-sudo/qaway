import ReportesMainView from './views/ReportesMainView'

export type ReportesViewMode = 'general'

/**
 * Orquestador oficial del módulo Reportes.
 * Delega WorkspaceShell y ModuleHeader a ReportsPage para evitar doble shell/header.
 */
export default function ReportesView() {
  return (
    <div data-module="reportes">
      <ReportesMainView />
    </div>
  )
}
