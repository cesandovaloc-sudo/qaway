/* ==============================================================
   QAWAY SHARED AGENTS - SERVICE
   ==============================================================

   Capa de servicio compartida para consumir el agente IA entrenado
   en el módulo 2-Agentes. Las apps del hub importan desde aquí
   en lugar de alcanzar directamente src/pages/5-qaway-hub/2-Agentes.

   Principio: una sola fuente de verdad, consumo compartido.
   ------------------------------------------------------------------ */

import type {
  TenantAgentWorkspace,
  TenantContext,
  ContextPackage,
  ComplianceAuditResult,
  AgentSimulationResult,
} from './types'

// Re-exportar las funciones del módulo Agentes (fuente de verdad)
export {
  assembleCompleteSystemPrompt,
  assemblePromptWithContext,
  compileCapa1Voice,
  compileCapa2Knowledge,
  compileFewShotGoldenExamples,
  auditPromptCompliance,
  simulateAgentResponse,
} from '../../pages/5-qaway-hub/2-agentes/services/promptEngine'

export {
  buildTenantContext,
  buildContextForTurn,
  createContextInspection,
  formatContextForPrompt,
} from '../../pages/5-qaway-hub/2-agentes/services/contextEngine'

// ==============================================================
// HELPERS DE CONSUMO COMPARTIDO
// ==============================================================

/** Verificar si un workspace de agente está listo para usarse */
export function isAgentWorkspaceReady(workspace: TenantAgentWorkspace | null | undefined): boolean {
  if (!workspace || !workspace.id) return false
  if (!workspace.agentName || !workspace.name) return false
  if (!workspace.aiSettings || !workspace.aiSettings.model) return false
  return true
}

/** Obtener el nombre visible del agente (fallback seguro) */
export function getAgentDisplayName(workspace: TenantAgentWorkspace | null | undefined): string {
  if (!workspace) return 'Asistente Virtual'
  return workspace.agentName || workspace.name || 'Asistente Virtual'
}

/** Verificar si el agente pasó la auditoría de cumplimiento (score >= 90) */
export function isAgentCompliant(audit: ComplianceAuditResult | null | undefined): boolean {
  return !!audit && audit.passed === true && audit.overallScore >= 90
}

/** Extraer un resumen corto del workspace para mostrar en UI de consumo */
export function summarizeAgentWorkspace(workspace: TenantAgentWorkspace): {
  name: string
  company: string
  industry: string
  tone: string
  model: string
  knowledgeCount: number
  faqCount: number
  goldenExamplesCount: number
} {
  return {
    name: workspace.agentName || 'Sin nombre',
    company: workspace.name || 'Sin empresa',
    industry: workspace.industry || 'Sin sector',
    tone: workspace.tone || 'profesional',
    model: workspace.aiSettings?.model || 'sin modelo',
    knowledgeCount: workspace.knowledgeBase?.length || 0,
    faqCount: workspace.faqs?.length || 0,
    goldenExamplesCount: (workspace.goldenExamples || []).filter(e => e.isApproved).length,
  }
}