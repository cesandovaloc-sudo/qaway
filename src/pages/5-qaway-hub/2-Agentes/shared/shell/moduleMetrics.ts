import type { AgentesModuleKey } from '../../config/routes'
import type { TenantAgentWorkspace } from '../../types/agent.types'

export interface ModuleRecordCount {
  total: number
  /** Unidad en plural (se usa con 0 y con 2+). */
  unit: string
  /** Unidad en singular (se usa con exactamente 1). */
  unitSingular: string
}

/** Unidad correcta según el total, para el contador del footer. */
export function formatRecordUnit(count: ModuleRecordCount): string {
  return count.total === 1 ? count.unitSingular : count.unit
}

/**
 * Contador de registros por módulo para el footer.
 * Se calcula desde el workspace activo (nunca desde localStorage).
 */
export function getModuleRecordCount(
  module: AgentesModuleKey,
  workspace: TenantAgentWorkspace
): ModuleRecordCount {
  switch (module) {
    case 'home':
      return {
        total: 8,
        unit: 'módulos disponibles',
        unitSingular: 'módulo disponible'
      }
    case 'training':
      return {
        total: workspace.goldenExamples.length,
        unit: 'ejemplos de oro',
        unitSingular: 'ejemplo de oro'
      }
    case 'playground':
      return {
        total: workspace.metrics.simulationsRun,
        unit: 'simulaciones',
        unitSingular: 'simulación'
      }
    case 'stresstest':
      return { total: 4, unit: 'rondas de estrés', unitSingular: 'ronda de estrés' }
    case 'corrections':
      return {
        total: workspace.correctionLogs.length,
        unit: 'correcciones',
        unitSingular: 'corrección'
      }
    case 'knowledge':
      return {
        total: workspace.knowledgeBase.length + workspace.faqs.length,
        unit: 'registros de catálogo',
        unitSingular: 'registro de catálogo'
      }
    case 'identity':
      return { total: 1, unit: 'perfiles de identidad', unitSingular: 'perfil de identidad' }
    case 'voice':
      return { total: 1, unit: 'perfiles de voz', unitSingular: 'perfil de voz' }
    case 'deploy':
      return {
        total: workspace.aiSettings.enabled ? 1 : 0,
        unit: 'canales configurados',
        unitSingular: 'canal configurado'
      }
    case 'livetraining':
      return {
        total: workspace.aiSettings.trainingMode ? 1 : 0,
        unit: 'sesiones activas',
        unitSingular: 'sesión activa'
      }
    case 'dashboard':
      return {
        total: workspace.metrics.totalConversations,
        unit: 'conversaciones analizadas',
        unitSingular: 'conversación analizada'
      }
    default:
      return { total: 0, unit: 'registros', unitSingular: 'registro' }
  }
}

export interface ModuleDetailFact {
  label: string
  value: string
}

const humanize = (value?: string | null) =>
  value ? value.replace(/_/g, ' ') : 'No definido'

/**
 * Ficha de detalle del módulo para el drawer del footer.
 * Resume el estado real del workspace activo, sin datos de demo.
 */
export function getModuleDetailFacts(
  module: AgentesModuleKey,
  workspace: TenantAgentWorkspace
): { general: ModuleDetailFact[]; module: ModuleDetailFact[] } {
  const settings = workspace.aiSettings
  const general: ModuleDetailFact[] = [
    { label: 'Marca', value: workspace.name },
    { label: 'Agente', value: workspace.agentName },
    { label: 'Canal', value: workspace.channel === 'whatsapp' ? 'WhatsApp' : 'Web' },
    { label: 'Rol', value: humanize(workspace.role) },
    { label: 'Tono', value: humanize(workspace.tone) }
  ]

  let moduleFacts: ModuleDetailFact[] = []

  switch (module) {
    case 'home':
      moduleFacts = [
        { label: 'Estado del agente', value: settings.enabled ? 'Activo' : 'Pausado' },
        { label: 'Ejemplos de oro', value: String(workspace.goldenExamples.length) },
        { label: 'Conversaciones', value: String(workspace.metrics.totalConversations) }
      ]
      break
    case 'training':
      moduleFacts = [
        { label: 'Ejemplos de oro', value: String(workspace.goldenExamples.length) },
        {
          label: 'Aprobados',
          value: String(workspace.goldenExamples.filter((example) => example.isApproved).length)
        }
      ]
      break
    case 'playground':
      moduleFacts = [
        { label: 'Proveedor', value: humanize(settings.provider) },
        { label: 'Modelo', value: settings.model },
        { label: 'Temperatura', value: String(settings.temperature) },
        { label: 'Simulaciones', value: String(workspace.metrics.simulationsRun) }
      ]
      break
    case 'stresstest':
      moduleFacts = [
        { label: 'Rondas ejecutadas', value: '4' },
        { label: 'Mensaje de derivación', value: workspace.handoverMessage || 'No definido' }
      ]
      break
    case 'corrections':
      moduleFacts = [
        { label: 'Correcciones', value: String(workspace.correctionLogs.length) },
        {
          label: 'Pendientes',
          value: String(workspace.correctionLogs.filter((log) => log.status === 'pendiente').length)
        }
      ]
      break
    case 'knowledge':
      moduleFacts = [
        { label: 'Conocimientos', value: String(workspace.knowledgeBase.length) },
        { label: 'FAQ', value: String(workspace.faqs.length) },
        { label: 'Derivación humana', value: workspace.handoverMessage || 'No definido' }
      ]
      break
    case 'identity':
      moduleFacts = [
        { label: 'Proveedor LLM', value: humanize(settings.provider) },
        { label: 'Modelo', value: settings.model },
        { label: 'Temperatura', value: String(settings.temperature) },
        { label: 'Modalidad', value: settings.mode === 'managed' ? 'Gestionado' : 'BYOK' }
      ]
      break
    case 'voice':
      moduleFacts = [
        { label: 'Arquetipo de voz', value: humanize(workspace.tone) },
        {
          label: 'Palabras de derivación',
          value: settings.human_handoff_keywords.join(', ') || 'No definidas'
        }
      ]
      break
    case 'deploy':
      moduleFacts = [
        { label: 'Canal', value: workspace.channel === 'whatsapp' ? 'WhatsApp (WABA)' : 'Web' },
        { label: 'Phone Number ID', value: settings.waba_phone_number_id || 'No configurado' },
        { label: 'Verify Token', value: settings.waba_verify_token ? 'Configurado' : 'Pendiente' },
        { label: 'WABA conectada', value: settings.waba_connected ? 'Sí' : 'No' }
      ]
      break
    case 'livetraining':
      moduleFacts = [
        { label: 'Modo entrenamiento', value: settings.trainingMode ? 'Activo' : 'Inactivo' },
        {
          label: 'Supervisores',
          value: settings.supervisorIds?.length ? String(settings.supervisorIds.length) : 'Sin asignar'
        }
      ]
      break
    case 'dashboard':
      moduleFacts = [
        { label: 'Conversaciones', value: String(workspace.metrics.totalConversations) },
        { label: 'Simulaciones', value: String(workspace.metrics.simulationsRun) },
        { label: 'Derivaciones', value: String(workspace.metrics.handoffCount) },
        { label: 'Compliance', value: `${workspace.metrics.complianceScore}%` }
      ]
      break
    default:
      moduleFacts = []
  }

  return { general, module: moduleFacts }
}
