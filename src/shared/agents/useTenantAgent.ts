/* ==============================================================
   QAWAY SHARED AGENTS - REACT HOOK (useTenantAgent)
   ==============================================================

   Hook headless reutilizable por cualquier app del Hub (CRM, GP, Tienda)
   para consumir el agente IA entrenado de un tenant sin duplicar lógica.
   Cada app aplica su propia UI sobre este contrato.
   ------------------------------------------------------------------ */

import { useState, useEffect, useMemo, useCallback } from 'react'
import {
  fetchTenantAgentWorkspace,
  saveTenantAgentConfig,
  isTenantAgentEnabled,
} from './loader'
import {
  assembleCompleteSystemPrompt,
  auditPromptCompliance,
  simulateAgentResponse,
  isAgentWorkspaceReady,
  isAgentCompliant,
  getAgentDisplayName,
  summarizeAgentWorkspace,
} from './service'
import {
  fetchAvailableRagProjects,
  runTenantAgent,
  type AgentRunResponse,
  type RagProjectOption,
} from './ragBridge'
import type {
  AiSettingsPayload,
  AgentSimulationResult,
  ComplianceAuditResult,
  TenantAgentWorkspace,
} from './types'

type AiSettingsWithRag = AiSettingsPayload & {
  allowed_rag_projects?: string[]
}

export interface UseTenantAgentResult {
  workspace: TenantAgentWorkspace | null
  loading: boolean
  saving: boolean
  runningLive: boolean
  enabled: boolean
  ready: boolean
  compliant: boolean
  displayName: string
  audit: ComplianceAuditResult | null
  summary: ReturnType<typeof summarizeAgentWorkspace> | null
  compiledPrompt: string
  availableRagProjects: RagProjectOption[]
  allowedRagProjects: string[]
  refresh: () => Promise<void>
  toggleEnabled: () => Promise<boolean>
  updateSettings: (patch: Partial<AiSettingsWithRag>) => Promise<boolean>
  setAllowedRagProjects: (projectIds: string[]) => Promise<boolean>
  testReply: (message: string) => AgentSimulationResult | null
  runLiveReply: (message: string, appSource?: string) => Promise<{ data: AgentRunResponse | null; error: string | null }>
}

/**
 * Hook compartido para gestionar y consultar el agente IA de un tenant
 * desde cualquier app del Hub sin acoplamiento visual.
 */
export function useTenantAgent(tenantId: string | null | undefined): UseTenantAgentResult {
  const [workspace, setWorkspace] = useState<TenantAgentWorkspace | null>(null)
  const [availableRagProjects, setAvailableRagProjects] = useState<RagProjectOption[]>([])
  const [loading, setLoading] = useState<boolean>(false)
  const [saving, setSaving] = useState<boolean>(false)
  const [runningLive, setRunningLive] = useState<boolean>(false)

  const validTenantId = tenantId && tenantId !== 'all' ? tenantId : ''

  const load = useCallback(async (forceRefresh = false) => {
    if (!validTenantId) {
      setWorkspace(null)
      return
    }
    setLoading(true)
    try {
      const [data, ragProjects] = await Promise.all([
        fetchTenantAgentWorkspace(validTenantId, { forceRefresh }),
        fetchAvailableRagProjects({ forceRefresh }),
      ])
      setWorkspace(data)
      setAvailableRagProjects(ragProjects)
    } finally {
      setLoading(false)
    }
  }, [validTenantId])

  useEffect(() => {
    void load(false)
  }, [load])

  const audit = useMemo(
    () => (workspace ? auditPromptCompliance(workspace) : null),
    [workspace],
  )

  const summary = useMemo(
    () => (workspace ? summarizeAgentWorkspace(workspace) : null),
    [workspace],
  )

  const compiledPrompt = useMemo(
    () => (workspace ? assembleCompleteSystemPrompt(workspace) : ''),
    [workspace],
  )

  const allowedRagProjects = useMemo(() => {
    const settings = workspace?.aiSettings as AiSettingsWithRag | undefined
    return Array.isArray(settings?.allowed_rag_projects) ? settings.allowed_rag_projects : []
  }, [workspace])

  const updateSettings = useCallback(
    async (patch: Partial<AiSettingsWithRag>): Promise<boolean> => {
      if (!validTenantId) return false
      setSaving(true)
      try {
        const updated = await saveTenantAgentConfig(validTenantId, patch as Partial<AiSettingsPayload>)
        if (!updated) return false
        setWorkspace(updated)
        return true
      } finally {
        setSaving(false)
      }
    },
    [validTenantId],
  )

  const toggleEnabled = useCallback(async (): Promise<boolean> => {
    if (!workspace) return false
    return updateSettings({ enabled: !workspace.aiSettings.enabled })
  }, [workspace, updateSettings])

  const setAllowedRagProjects = useCallback(
    async (projectIds: string[]): Promise<boolean> => {
      return updateSettings({ allowed_rag_projects: projectIds })
    },
    [updateSettings],
  )

  const testReply = useCallback(
    (message: string): AgentSimulationResult | null => {
      if (!workspace || !message.trim()) return null
      return simulateAgentResponse(workspace, message.trim())
    },
    [workspace],
  )

  const runLiveReply = useCallback(
    async (message: string, appSource = 'crm') => {
      if (!validTenantId || !message.trim()) {
        return { data: null, error: 'Selecciona un tenant y escribe un mensaje.' }
      }
      setRunningLive(true)
      try {
        return await runTenantAgent({
          tenantId: validTenantId,
          message,
          appSource,
        })
      } finally {
        setRunningLive(false)
      }
    },
    [validTenantId],
  )

  return {
    workspace,
    loading,
    saving,
    runningLive,
    enabled: isTenantAgentEnabled(workspace),
    ready: isAgentWorkspaceReady(workspace),
    compliant: isAgentCompliant(audit),
    displayName: getAgentDisplayName(workspace),
    audit,
    summary,
    compiledPrompt,
    availableRagProjects,
    allowedRagProjects,
    refresh: () => load(true),
    toggleEnabled,
    updateSettings,
    setAllowedRagProjects,
    testReply,
    runLiveReply,
  }
}
