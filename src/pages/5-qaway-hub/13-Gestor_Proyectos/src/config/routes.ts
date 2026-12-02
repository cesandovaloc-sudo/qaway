import {
  MODULE_SLUGS,
  MODULE_STORAGE_KEY,
  SLUG_TO_MODULE,
  USER_ROLE_STORAGE_KEY,
  type ModuleKey,
} from '../types';

export { MODULE_SLUGS, MODULE_STORAGE_KEY, SLUG_TO_MODULE, USER_ROLE_STORAGE_KEY };

export const PROJECT_BASE_ROUTE = '/hub/gestor_proyectos/proyecto';
export const ELEMENT_DETAIL_BASE = `${PROJECT_BASE_ROUTE}/elemento`;

export function buildElementDetailUrl(elementoId: string): string {
  return `${ELEMENT_DETAIL_BASE}/${encodeURIComponent(elementoId)}`;
}

export function isElementDetailPath(pathname: string): boolean {
  return /\/hub\/gestor_proyectos\/proyecto(?:\/gantt)?\/elemento\/[^/]+/.test(pathname);
}

export function readStoredModule(): ModuleKey {
  try {
    const saved = localStorage.getItem(MODULE_STORAGE_KEY) as ModuleKey;
    if (saved === 'tareas') return 'tareas2';
    if (saved === 'reuniones') return 'reuniones2';
    const validModules: ModuleKey[] = [
      'resumen',
      'cronograma',
      'sedes',
      'tareas2',
      'reuniones2',
      'reportes2',
      'usuarios',
      'moduloModelo',
      'configuracion',
    ];
    if (validModules.includes(saved)) return saved;
    return 'cronograma';
  } catch {
    return 'cronograma';
  }
}

export function resolveModuleFromPath(path: string): ModuleKey {
  try {
    const clean = path.replace(/\/+$/, '') || '/';
    if (clean.startsWith(`${MODULE_SLUGS.configuracion}/`)) {
      return 'configuracion';
    }
    if (SLUG_TO_MODULE[clean]) {
      if (
        SLUG_TO_MODULE[clean] === 'pruebas' ||
        SLUG_TO_MODULE[clean] === 'hitos' ||
        SLUG_TO_MODULE[clean] === 'actas'
      ) {
        return 'cronograma';
      }
      return SLUG_TO_MODULE[clean];
    }
  } catch {
    /* fallback */
  }
  return readStoredModule();
}
