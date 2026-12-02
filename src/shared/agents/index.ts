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

// Loader Supabase con caché e in-flight deduplication
export {
  fetchTenantAgentWorkspace,
  saveTenantAgentConfig,
  isTenantAgentEnabled,
  invalidateTenantAgentCache,
} from './loader'

// Hook headless reutilizable por apps del Hub
export { useTenantAgent } from './useTenantAgent'
export type { UseTenantAgentResult } from './useTenantAgent'

// Puente RAG (/hub/rag) y runtime centralizado agent-run
export { fetchAvailableRagProjects, runTenantAgent } from './ragBridge'
export type {
  RagProjectOption,
  AgentRunHistoryTurn,
  AgentRunRequest,
  AgentRunResponse,
} from './ragBridge'

// Versión del paquete
export const VERSION = '1.0.0'