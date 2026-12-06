/**
 * Navegación canónica de Agentes Studio.
 *
 * El orden del menú y las etiquetas viven aquí, no en la vista.
 * Los iconos se resuelven en la página para no acoplar datos a React.
 */

import type { AgentesModuleKey } from './routes'

export const AGENTES_NAV_SECTION = 'Entrenamiento & Calibración'

export const AGENTES_MODULE_LABELS: Record<AgentesModuleKey, string> = {
  home: 'Inicio',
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

/** Etiquetas cortas para el menú lateral (1 sola fila sin truncar en w-60). */
export const AGENTES_SIDEBAR_LABELS: Record<AgentesModuleKey, string> = {
  home: 'Inicio',
  training: 'Entrenador de Oro',
  playground: 'Simulador',
  stresstest: 'Batería de Estrés',
  corrections: 'Notas de Corrección',
  knowledge: 'Catálogo & Traspaso',
  identity: 'Identidad & LLM',
  voice: 'Voz, Tono & PAIR',
  deploy: 'Despliegue WABA',
  livetraining: 'Entrenamiento en Vivo',
  dashboard: 'Dashboard Ejecutivo'
}

/** Descripción corta por módulo para el ModuleHeader uniforme. */
export const AGENTES_MODULE_DESCRIPTIONS: Record<AgentesModuleKey, string> = {
  home:
    'Vista general de tu agente consultivo: métricas clave, configuración rápida y acceso directo a todos los módulos del Hub.',
  training:
    'Inyecta pares pregunta difícil ➔ respuesta ideal aprobada para que el agente aprenda el criterio comercial de la marca sin re-entrenamientos.',
  playground:
    'Simula conversaciones de WhatsApp y web con el prompt compilado y audita el contexto recuperado turno por turno.',
  stresstest:
    'Red teaming ético en cuatro rondas: happy path, fuera de catálogo, derivación humana e insultos o intentos de manipulación.',
  corrections:
    'Registra consultas reales, la respuesta incorrecta y la corrección humana para convertirla en Ejemplo de Oro.',
  knowledge:
    'Gestiona el catálogo, preguntas frecuentes y el traspaso humano que alimentan el contexto recuperado del agente.',
  identity:
    'Define el rol, tono, proveedor y temperatura del motor LLM bajo los guardrails inviolables de la Ley 31814.',
  voice:
    'Calibra el arquetipo de voz, las palabras de derivación y la consistencia PAIR de cada respuesta.',
  deploy:
    'Conecta WhatsApp Business (WABA) y el widget web, y verifica el webhook real del agente.',
  livetraining:
    'Supervisa conversaciones en vivo: aprueba, rechaza o corrige respuestas del agente antes de publicarlas.',
  dashboard:
    'Métricas ejecutivas de conversaciones, simulaciones, derivaciones y cumplimiento normativo del agente.'
}

/** Orden visible del menú lateral (dashboard se abre desde el acceso de métricas). */
export const AGENTES_NAV_ORDER: AgentesModuleKey[] = [
  'home',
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
