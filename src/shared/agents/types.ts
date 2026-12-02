/* ==============================================================
   QAWAY SHARED AGENTS - TYPES
   ==============================================================

   Tipos compartidos para consumir el agente IA entrenado en el
   módulo 2-Agentes desde cualquier app del hub (CRM, Inventario, etc.)
   sin duplicar configuración ni responsabilidad.

   Principio: una sola fuente de verdad (Agentes), consumo compartido.
   ------------------------------------------------------------------ */

// Re-exportar los tipos del módulo Agentes (fuente de verdad)
export type {
  TenantAgentWorkspace,
  TenantContext,
  ContextPackage,
  ContextInspection,
  ComplianceAuditResult,
  TenantAgentWorkspace as AgentWorkspace,
} from '../../pages/5-qaway-hub/2-Agentes/types/agent.types'

export type {
  ModelProvider,
  BillingMode,
  AgentRole,
  ToneArchetype,
  KnowledgeItem,
  FaqItem,
  GoldenExample,
  AiSettingsPayload,
  ChatMessage,
  VectorSearchResult,
  ToolDefinition,
  ConversationMemory,
} from '../../pages/5-qaway-hub/2-Agentes/types/agent.types'

/** Identificador de tenant para resolver el agente correcto */
export type TenantId = string

/** Resultado de simular una respuesta del agente */
export interface AgentSimulationResult {
  reply: string
  isHumanRequested: boolean
  isSensitiveBlocked: boolean
  isInjectionBlocked: boolean
  matchedGoldenExampleId?: string
}

/** Entrada para ensamblar el system prompt */
export interface AgentPromptRequest {
  workspace: TenantAgentWorkspace
  contextPackage?: ContextPackage
  userMessage?: string
}