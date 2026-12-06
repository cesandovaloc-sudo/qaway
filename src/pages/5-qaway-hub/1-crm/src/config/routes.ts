/**
 * Rutas canónicas del CRM.
 * Cada módulo vive en `src/modules/<slug>/` y se resuelve por slug en la URL,
 * igual que `13-Gestor_Proyectos` resuelve sus módulos por ruta.
 */

export type CrmModuleKey =
  | 'resumen'
  | 'leads'
  | 'pipeline'
  | 'clientes'
  | 'automatizaciones'
  | 'tareas'
  | 'mensajes'
  | 'campaigns'
  | 'configuracion'
  | 'modulo';

export type CrmRole = 'management' | 'marketing' | 'sales';

export const CRM_BASE_PATH = '/hub/crm';

export const DEFAULT_MODULE: CrmModuleKey = 'resumen';

export const MODULE_SLUGS = {
  resumen: 'resumen',
  leads: 'leads',
  pipeline: 'pipeline',
  clientes: 'clientes',
  automatizaciones: 'automatizaciones',
  tareas: 'tareas',
  mensajes: 'mensajes',
  campaigns: 'campaigns',
  configuracion: 'configuracion',
  modulo: 'modulo',
} as const satisfies Record<CrmModuleKey, string>;

export const SLUG_TO_MODULE = Object.fromEntries(
  Object.entries(MODULE_SLUGS).map(([key, slug]) => [slug, key]),
) as Record<string, CrmModuleKey>;

/** Pestañas y enlaces antiguos que siguen entrando al CRM. */
export const LEGACY_TAB_ALIASES: Record<string, CrmModuleKey> = {
  dashboard: 'resumen',
  kanban: 'pipeline',
  whatsapp: 'mensajes',
  reportes: 'campaigns',
};

export function buildModulePath(module: CrmModuleKey): string {
  return `${CRM_BASE_PATH}/${MODULE_SLUGS[module]}`;
}

/**
 * Resuelve el módulo desde `/hub/crm/<slug>`, `/hub/crm?tab=<pestaña>` o
 * `/hub/crm#<pestaña>`. Devuelve `null` cuando la ruta no es de un módulo.
 */
export function resolveModuleFromPath(input: string): CrmModuleKey | null {
  if (!input) return null;

  const [pathAndQuery = '', rawHash = ''] = input.split('#');
  const [rawPath = '', rawQuery = ''] = pathAndQuery.split('?');
  const pathname = rawPath.replace(/\/+$/, '');

  const suffix = pathname.startsWith(CRM_BASE_PATH)
    ? pathname.slice(CRM_BASE_PATH.length)
    : '';
  const segment = suffix.replace(/^\/+/, '').split('/')[0] ?? '';
  const candidate = segment || rawHash;

  if (candidate && SLUG_TO_MODULE[candidate]) return SLUG_TO_MODULE[candidate];
  if (candidate && LEGACY_TAB_ALIASES[candidate]) return LEGACY_TAB_ALIASES[candidate];

  const tab = new URLSearchParams(rawQuery).get('tab');
  if (tab && LEGACY_TAB_ALIASES[tab]) return LEGACY_TAB_ALIASES[tab];
  if (tab && SLUG_TO_MODULE[tab]) return SLUG_TO_MODULE[tab];

  return null;
}

export function isModulePath(input: string): boolean {
  return resolveModuleFromPath(input) !== null;
}
