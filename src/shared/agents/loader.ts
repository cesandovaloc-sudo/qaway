/* ==============================================================
   QAWAY SHARED AGENTS - LOADER (SUPABASE + IN-FLIGHT CACHE)
   ==============================================================

   Carga única por recurso (tenantId) del agente IA entrenado en
   public.tenants.ai_settings, evitando consultas duplicadas entre
   módulos o capas (regla de rendimiento de AGENTS.md).
   ------------------------------------------------------------------ */

import { supabase } from '@/config/supabase'
import type { AiSettingsPayload, TenantAgentWorkspace } from './types'

interface TenantAgentRow {
  id: string
  name: string | null
  slug: string | null
  ai_settings: Partial<AiSettingsPayload> | null
}

const workspaceCache = new Map<string, TenantAgentWorkspace>()
const inFlightRequests = new Map<string, Promise<TenantAgentWorkspace | null>>()

const DEFAULT_AI_SETTINGS: AiSettingsPayload = {
  enabled: false,
  provider: 'gemini',
  model: 'gemini-2.5-flash',
  mode: 'managed',
  api_key: null,
  temperature: 0.3,
  system_prompt: '',
  waba_phone_number_id: null,
  human_handoff_keywords: ['asesor', 'humano', 'persona', 'soporte'],
}

function mapTenantRowToWorkspace(row: TenantAgentRow): TenantAgentWorkspace {
  const rawSettings = row.ai_settings ?? {}
  const aiSettings: AiSettingsPayload = {
    ...DEFAULT_AI_SETTINGS,
    ...rawSettings,
    human_handoff_keywords: Array.isArray(rawSettings.human_handoff_keywords)
      ? rawSettings.human_handoff_keywords
      : DEFAULT_AI_SETTINGS.human_handoff_keywords,
  }

  const companyName = row.name?.trim() || 'Empresa'

  return {
    id: row.id,
    slug: row.slug?.trim() || row.id,
    name: companyName,
    industry: 'General',
    role: 'atencion_general',
    agentName: `Asistente ${companyName}`,
    tone: 'cercano_empatico',
    aiSettings,
    knowledgeBase: [],
    faqs: [],
    goldenExamples: [],
    correctionLogs: [],
    welcomeGreeting: `Hola, soy el asistente virtual de ${companyName}. ¿En qué puedo ayudarte?`,
    handoverMessage: 'Te estoy transfiriendo con un asesor humano de nuestro equipo.',
    channel: aiSettings.waba_connected ? 'whatsapp' : 'web',
    metrics: {
      totalConversations: 0,
      simulationsRun: 0,
      handoffCount: 0,
      complianceScore: 0,
    },
  }
}

/**
 * Obtiene el workspace del agente entrenado para un tenant desde Supabase,
 * deduplicando llamadas concurrentes y cacheando por tenantId en memoria.
 */
export async function fetchTenantAgentWorkspace(
  tenantId: string,
  options?: { forceRefresh?: boolean },
): Promise<TenantAgentWorkspace | null> {
  if (!tenantId) return null

  if (!options?.forceRefresh) {
    const cached = workspaceCache.get(tenantId)
    if (cached) return cached

    const pending = inFlightRequests.get(tenantId)
    if (pending) return pending
  }

  const request = (async (): Promise<TenantAgentWorkspace | null> => {
    try {
      const { data, error } = await supabase
        .from('core_tenants')
        .select('id, name, slug, ai_settings')
        .eq('id', tenantId)
        .maybeSingle()

      if (error || !data) return null

      const workspace = mapTenantRowToWorkspace(data as TenantAgentRow)
      workspaceCache.set(tenantId, workspace)
      return workspace
    } catch {
      return null
    } finally {
      inFlightRequests.delete(tenantId)
    }
  })()

  inFlightRequests.set(tenantId, request)
  return request
}

/** Verifica si el tenant tiene habilitado el agente IA en su configuración/plan. */
export function isTenantAgentEnabled(workspace: TenantAgentWorkspace | null | undefined): boolean {
  return !!workspace?.aiSettings?.enabled
}

/** Guarda cambios permitidos en tenants.ai_settings e invalida la caché del tenant. */
export async function saveTenantAgentConfig(
  tenantId: string,
  patch: Partial<AiSettingsPayload>,
): Promise<TenantAgentWorkspace | null> {
  if (!tenantId) return null

  const current = await fetchTenantAgentWorkspace(tenantId)
  const mergedSettings: AiSettingsPayload = {
    ...DEFAULT_AI_SETTINGS,
    ...(current?.aiSettings ?? {}),
    ...patch,
  }

  const { error } = await supabase
    .from('core_tenants')
    .update({ ai_settings: mergedSettings })
    .eq('id', tenantId)

  if (error) return null

  invalidateTenantAgentCache(tenantId)
  return fetchTenantAgentWorkspace(tenantId, { forceRefresh: true })
}

/** Invalida la caché del agente para un tenant específico o para todos. */
export function invalidateTenantAgentCache(tenantId?: string): void {
  if (tenantId) {
    workspaceCache.delete(tenantId)
    inFlightRequests.delete(tenantId)
    return
  }
  workspaceCache.clear()
  inFlightRequests.clear()
}
