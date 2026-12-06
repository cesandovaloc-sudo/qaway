import type { AgendaModuleId } from './routes'

export interface AgendaNavItem {
  id: AgendaModuleId
  label: string
  description: string
  /** Si el módulo aparece en la navegación lateral principal del Hub */
  showInSidebar: boolean
}

export const MODULE_LABELS: Record<AgendaModuleId, string> = {
  inicio: 'Inicio',
  panel: 'Panel de Control',
  reservas: 'Reservas Públicas',
  gestion: 'Gestión de Cita',
}

export const AGENDA_NAV_ITEMS: AgendaNavItem[] = [
  {
    id: 'inicio',
    label: MODULE_LABELS.inicio,
    description: 'Resumen de agenda, accesos rápidos y vista previa de reservas.',
    showInSidebar: true,
  },
  {
    id: 'panel',
    label: MODULE_LABELS.panel,
    description: 'Administración de servicios, disponibilidad semanal y citas.',
    showInSidebar: true,
  },
  {
    id: 'reservas',
    label: MODULE_LABELS.reservas,
    description: 'Flujo público de reserva por negocio y tipo de evento.',
    showInSidebar: true,
  },
  {
    id: 'gestion',
    label: MODULE_LABELS.gestion,
    description: 'Consulta, reprogramación y cancelación mediante token.',
    showInSidebar: false,
  },
]
