/**
 * Rutas canónicas de Agentes Studio.
 *
 * Regla del estándar Hub: 1 módulo = 1 slug de dominio propio.
 * Las vistas no deben hardcodear URLs; todo se resuelve desde aquí.
 */

export const AGENTES_BASE_PATH = '/hub/agentes'

export type AgentesModuleKey =
  | 'home'
  | 'training'
  | 'playground'
  | 'stresstest'
  | 'corrections'
  | 'knowledge'
  | 'identity'
  | 'voice'
  | 'deploy'
  | 'livetraining'
  | 'dashboard'

export type AgentesModuleSlug =
  | 'inicio'
  | 'entrenamiento'
  | 'simulador'
  | 'estres'
  | 'correcciones'
  | 'catalogo'
  | 'identidad'
  | 'voz'
  | 'despliegue'
  | 'entrenamiento-vivo'
  | 'dashboard'

/** Slug canónico de cada módulo (interno -> URL). */
export const AGENTES_MODULE_SLUGS: Record<AgentesModuleKey, AgentesModuleSlug> = {
  home: 'inicio',
  training: 'entrenamiento',
  playground: 'simulador',
  stresstest: 'estres',
  corrections: 'correcciones',
  knowledge: 'catalogo',
  identity: 'identidad',
  voice: 'voz',
  deploy: 'despliegue',
  livetraining: 'entrenamiento-vivo',
  dashboard: 'dashboard'
}

/** Reverso del mapa anterior (URL -> interno). */
export const AGENTES_SLUG_MODULES: Record<AgentesModuleSlug, AgentesModuleKey> = {
  inicio: 'home',
  entrenamiento: 'training',
  simulador: 'playground',
  estres: 'stresstest',
  correcciones: 'corrections',
  catalogo: 'knowledge',
  identidad: 'identity',
  voz: 'voice',
  despliegue: 'deploy',
  'entrenamiento-vivo': 'livetraining',
  dashboard: 'dashboard'
}

/** Módulo que se muestra en /hub/agentes sin slug. */
export const DEFAULT_AGENTES_MODULE: AgentesModuleKey = 'home'

export function isAgentesModuleKey(value: unknown): value is AgentesModuleKey {
  return typeof value === 'string' && value in AGENTES_MODULE_SLUGS
}

export function isAgentesModuleSlug(value: unknown): value is AgentesModuleSlug {
  return typeof value === 'string' && value in AGENTES_SLUG_MODULES
}

export function moduleToSlug(module: AgentesModuleKey): AgentesModuleSlug {
  return AGENTES_MODULE_SLUGS[module]
}

/** Slug -> módulo. Un slug desconocido cae al módulo por defecto. */
export function slugToModule(slug?: string | null): AgentesModuleKey {
  return isAgentesModuleSlug(slug) ? AGENTES_SLUG_MODULES[slug] : DEFAULT_AGENTES_MODULE
}

/** URL canónica de un módulo, lista para `navigate()`. */
export function agentesModulePath(module: AgentesModuleKey): string {
  return `${AGENTES_BASE_PATH}/${AGENTES_MODULE_SLUGS[module]}`
}

/**
 * Resuelve el módulo desde un pathname real, por ejemplo:
 * `/hub/agentes/voz` -> `voice`
 * `/hub/agentes/voz/elemento/123` -> `voice`
 * `/hub/agentes` -> módulo por defecto
 */
export function resolveAgentesModuleFromPath(pathname?: string | null): AgentesModuleKey {
  const clean = String(pathname || '')
    .split('?')[0]
    .split('#')[0]
    .replace(/\/+$/, '')

  if (!clean.startsWith(AGENTES_BASE_PATH)) return DEFAULT_AGENTES_MODULE

  const rest = clean.slice(AGENTES_BASE_PATH.length).replace(/^\//, '')
  const [first] = rest.split('/')
  return slugToModule(first)
}
