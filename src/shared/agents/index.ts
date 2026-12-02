/* ==============================================================
   QAWAY SHARED AGENTS - PUBLIC API
   ==============================================================

   Módulo compartido para consumir el agente IA entrenado en
   2-Agentes desde cualquier app del hub sin duplicar configuración.

   Principio: importa solo lo que necesitas, cuando lo necesitas.
   ------------------------------------------------------------------ */

// Tipos
export type {
  TenantAgentWorkspace,
  TenantContext,
  ContextPackage,
  ContextInspection,
  ComplianceAuditResult,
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
  TenantId,
  AgentSimulationResult,
  AgentPromptRequest,
} from './types'

// Servicio (facade sobre promptEngine + contextEngine)
export {
  assembleCompleteSystemPrompt,
  assemblePromptWithContext,
  compileCapa1Voice,
  compileCapa2Knowledge,
  compileFewShotGoldenExamples,
  auditPromptCompliance,
  simulateAgentResponse,
  buildTenantContext,
  buildContextForTurn,
  createContextInspection,
  formatContextForPrompt,
  isAgentWorkspaceReady,
  getAgentDisplayName,
  isAgentCompliant,
  summarizeAgentWorkspace,
} from './service'

// Helpers
export {
  emptyContextPackage,
  truncatePrompt,
} from './helpers'

// Versión del paquete
export const VERSION = '1.0.0'