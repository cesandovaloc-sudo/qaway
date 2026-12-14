import type { ClinicaModuleSlug } from './routes'

export interface NavItemConfig {
  slug: ClinicaModuleSlug
  label: string
  description: string
  iconName: 'LayoutDashboard' | 'Users' | 'Syringe' | 'BellRing' | 'Calendar' | 'Receipt' | 'Settings'
}

export const MODULE_LABELS: Record<ClinicaModuleSlug, { title: string; subtitle: string }> = {
  resumen: {
    title: 'Resumen · Clínica',
    subtitle: 'Indicadores clínicos, alertas próximas y acceso rápido a pacientes.',
  },
  pacientes: {
    title: 'Pacientes',
    subtitle: 'Directorio de pacientes humanos y veterinarios con su expediente SOAP.',
  },
  vacunas: {
    title: 'Vacunas',
    subtitle: 'Control de esquemas aplicados, lotes y próximos refuerzos.',
  },
  recordatorios: {
    title: 'Recordatorios',
    subtitle: 'Alertas automáticas y seguimientos programados por email o WhatsApp.',
  },
  citas: {
    title: 'Citas',
    subtitle: 'Agenda de citas vinculada con la app Citas.',
  },
  cobros: {
    title: 'Cobros',
    subtitle: 'Cobro de consultas e insumos desde Inventario.',
  },
  configuracion: {
    title: 'Configuración',
    subtitle: 'Datos de la clínica, miembros y preferencias del espacio.',
  },
}

export const CLINICA_NAV_ITEMS: NavItemConfig[] = [
  {
    slug: 'resumen',
    label: 'Resumen',
    description: 'Visión general de la clínica',
    iconName: 'LayoutDashboard',
  },
  {
    slug: 'pacientes',
    label: 'Pacientes',
    description: 'Expedientes y fichas clínicas',
    iconName: 'Users',
  },
  {
    slug: 'vacunas',
    label: 'Vacunas',
    description: 'Registro y refuerzos',
    iconName: 'Syringe',
  },
  {
    slug: 'recordatorios',
    label: 'Recordatorios',
    description: 'Alertas y notificaciones',
    iconName: 'BellRing',
  },
  {
    slug: 'citas',
    label: 'Citas',
    description: 'Agenda y reservas',
    iconName: 'Calendar',
  },
  {
    slug: 'cobros',
    label: 'Cobros',
    description: 'Cobro de consultas',
    iconName: 'Receipt',
  },
]

export const CLINICA_SETTINGS_NAV: NavItemConfig = {
  slug: 'configuracion',
  label: 'Configuración',
  description: 'Ajustes de la clínica',
  iconName: 'Settings',
}
