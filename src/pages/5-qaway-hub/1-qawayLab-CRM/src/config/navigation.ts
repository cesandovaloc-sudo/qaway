import type { CrmModuleKey, CrmRole } from './routes';

export const MODULE_LABELS: Record<CrmModuleKey, string> = {
  resumen: 'Resumen',
  leads: 'Leads',
  pipeline: 'Pipeline',
  clientes: 'Clientes',
  automatizaciones: 'Automatizaciones',
  tareas: 'Tareas',
  mensajes: 'Mensajes',
  campaigns: 'Campañas',
  configuracion: 'Configuración',
  modulo: 'Módulo Modelo',
};

/**
 * Módulos del menú por rol. `configuracion` no entra aquí: es la entrada fija
 * del pie del sidebar. `modulo` tampoco: es plantilla interna sin entrada de menú.
 */
export const ROLE_MODULES: Record<CrmRole, CrmModuleKey[]> = {
  management: [
    'resumen',
    'leads',
    'pipeline',
    'clientes',
    'automatizaciones',
    'tareas',
    'mensajes',
    'campaigns',
  ],
  marketing: ['resumen', 'leads', 'campaigns', 'automatizaciones'],
  sales: ['resumen', 'leads', 'pipeline', 'clientes', 'tareas', 'mensajes'],
};

export const DEFAULT_MODULE_BY_ROLE: Record<CrmRole, CrmModuleKey> = {
  management: 'resumen',
  marketing: 'resumen',
  sales: 'resumen',
};
