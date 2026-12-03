/**
 * Navegación canónica de Agentes Studio.
 *
 * El orden del menú y las etiquetas viven aquí, no en la vista.
 * Los iconos se resuelven en la página para no acoplar datos a React.
 */

import type { AgentesModuleKey } from './routes'

export const AGENTES_NAV_SECTION = 'Entrenamiento & Calibración'

export const AGENTES_MODULE_LABELS: Record<AgentesModuleKey, string> = {
  training: 'Entrenador de Oro (Few-Shot)',
  playground: 'Simulador WhatsApp & Web',
  stresstest: 'Batería de Estrés (Red Teaming)',
  corrections: 'Notas de Corrección',
  knowledge: 'Catálogo & Traspaso Humano',
  identity: 'Identidad & Motor LLM',
  voice: 'Voz, Tono & PAIR',
  deploy: 'Despliegue WABA & Web',
  livetraining: 'Entrenamiento en Vivo',
  dashboard: 'Dashboard Ejecutivo'
}

/** Orden visible del menú lateral (dashboard se abre desde el acceso de métricas). */
export const AGENTES_NAV_ORDER: AgentesModuleKey[] = [
  'training',
  'playground',
  'stresstest',
  'corrections',
  'knowledge',
  'identity',
  'voice',
  'deploy',
  'livetraining'
]
