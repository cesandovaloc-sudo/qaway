/* ==============================================================
   QAWAY SHARED AGENTS - HELPERS
   ============================================================== */

import type { TenantAgentWorkspace, ContextPackage } from './types'

/** Construir un ContextPackage vacío (fallback cuando no hay contexto recuperado) */
export function emptyContextPackage(workspace: TenantAgentWorkspace, query: string): ContextPackage {
  return {
    config: {
      agentName: workspace.agentName,
      tone: workspace.tone,
      role: workspace.role,
      channel: workspace.channel,
      aiSettings: {
        provider: workspace.aiSettings.provider,
        model: workspace.aiSettings.model,
        temperature: workspace.aiSettings.temperature,
        human_handoff_keywords: workspace.aiSettings.human_handoff_keywords || [],
      },
    },
    relevantKnowledge: [],
    memory: {
      conversationId: '',
      recentTurns: [],
    },
    allowedTools: [],
    retrievedAt: Date.now(),
    query,
  }
}

/** Truncar un system prompt a un máximo de caracteres (para logs/debug) */
export function truncatePrompt(prompt: string, maxChars: number = 500): string {
  if (prompt.length <= maxChars) return prompt
  return prompt.slice(0, maxChars) + '... [truncado]'
}