import PuntoDeVentaMainView from './views/PuntoDeVentaMainView'

export type PuntoDeVentaViewMode = 'general'

/**
 * Orquestador oficial del módulo Punto de Venta.
 * Delega WorkspaceShell y ModuleHeader a NewSalePage para evitar doble shell/header.
 */
export default function PuntoDeVentaView() {
  return (
    <div data-module="punto-de-venta">
      <PuntoDeVentaMainView />
    </div>
  )
}
