/* ==============================================================
   QAWAY SHARED AGENTS - RAG BRIDGE & RUNTIME CLIENT (FASE 2)
   ==============================================================

   Conecta el agente compartido con la app RAG existente (/hub/rag:
   rag_projects + match_rag_chunks) y ejecuta el runtime único
   `agent-run` en Supabase Edge Functions.
   ------------------------------------------------------------------ */

import { supabase } from '@/config/supabase'

export interface RagProjectOption {
  id: string
  name: string
  category: string
  badge: string
}

export interface AgentRunHistoryTurn {
  role: 'user' | 'assistant'
  content: string
}

export interface AgentRunRequest {
  tenantId: string
  message: string
  appSource?: string
  history?: AgentRunHistoryTurn[]
}

export interface AgentRunResponse {
  reply: string
  model: string
  ragChunksUsed: number
  allowedProjects: string[]
}

let ragProjectsCache: RagProjectOption[] | null = null
let ragProjectsInFlight: Promise<RagProjectOption[]> | null = null

/**
 * Obtiene los proyectos RAG disponibles desde `rag_projects` (/hub/rag)
 * con caché en memoria y deduplicación in-flight.
 */
export async function fetchAvailableRagProjects(
  options?: { forceRefresh?: boolean },
): Promise<RagProjectOption[]> {
  if (!options?.forceRefresh) {
    if (ragProjectsCache) return ragProjectsCache
    if (ragProjectsInFlight) return ragProjectsInFlight
  }

  const request = (async (): Promise<RagProjectOption[]> => {
    try {
      const { data, error } = await supabase
        .from('rag_projects')
        .select('id, name, category, badge')
        .order('updated_at', { ascending: false })

      if (error || !data) return []

      const mapped: RagProjectOption[] = data.map((row: Record<string, unknown>) => ({
        id: String(row.id ?? ''),
        name: String(row.name ?? 'Proyecto RAG'),
        category: String(row.category ?? 'General'),
        badge: String(row.badge ?? 'Activo'),
      }))

      ragProjectsCache = mapped
      return mapped
    } catch {
      return []
    } finally {
      ragProjectsInFlight = null
    }
  })()

  ragProjectsInFlight = request
  return request
}

/**
 * Ejecuta el agente entrenado del tenant a través de la Edge Function
 * centralizada `agent-run` (JWT + tenant_id + proyectos RAG permitidos).
 */
export async function runTenantAgent(
  request: AgentRunRequest,
): Promise<{ data: AgentRunResponse | null; error: string | null }> {
  if (!request.tenantId || !request.message.trim()) {
    return { data: null, error: 'Falta tenantId o mensaje.' }
  }

  const { data, error } = await supabase.functions.invoke<AgentRunResponse>('agent-run', {
    body: {
      tenant_id: request.tenantId,
      message: request.message.trim(),
      app_source: request.appSource ?? 'crm',
      history: request.history ?? [],
    },
  })

  if (error) {
    return { data: null, error: error.message || 'No se pudo ejecutar agent-run.' }
  }

  return { data: data ?? null, error: null }
}
