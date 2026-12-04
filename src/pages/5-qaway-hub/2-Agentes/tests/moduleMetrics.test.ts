import { describe, expect, it } from 'vitest'
import { AGENTES_MODULE_SLUGS, type AgentesModuleKey } from '../config/routes'
import { getModuleDetailFacts, getModuleRecordCount, formatRecordUnit } from '../shared/shell/moduleMetrics'
import type { TenantAgentWorkspace } from '../types/agent.types'

const workspace: TenantAgentWorkspace = {
  id: 'tenant-test',
  slug: 'test',
  name: 'Test',
  industry: 'Servicios',
  role: 'consultoria_ventas',
  agentName: 'Test Bot',
  tone: 'ejecutivo_formal',
  welcomeGreeting: 'Hola',
  handoverMessage: 'Derivando a un asesor',
  channel: 'whatsapp',
  aiSettings: {
    enabled: true,
    provider: 'gemini',
    model: 'gemini-2.5-flash',
    mode: 'managed',
    api_key: null,
    temperature: 0.3,
    system_prompt: '',
    waba_phone_number_id: '123456789',
    human_handoff_keywords: ['humano', 'asesor'],
    trainingMode: true
  },
  knowledgeBase: [
    { id: 'k1', title: 'Producto', category: 'catalogo', description: 'Descripción' }
  ],
  faqs: [{ id: 'f1', question: '¿Horario?', answer: '9 a 6' }],
  goldenExamples: [
    {
      id: 'g1',
      category: 'precio',
      userQuestion: '¿Cuánto cuesta?',
      idealAnswer: 'Depende del plan.',
      rationale: 'No regatear.',
      isApproved: true
    }
  ],
  correctionLogs: [
    {
      id: 'c1',
      timestamp: 0,
      dateString: '01-01-2026',
      userQuery: 'Consulta',
      badAgentReply: 'Respuesta mala',
      humanCorrection: 'Respuesta buena',
      status: 'pendiente'
    }
  ],
  metrics: {
    totalConversations: 12,
    simulationsRun: 5,
    handoffCount: 2,
    complianceScore: 98
  }
}

describe('footer y ficha de detalle de Agentes', () => {
  const modules = Object.keys(AGENTES_MODULE_SLUGS) as AgentesModuleKey[]

  it('los 10 módulos devuelven un contador numérico y una unidad', () => {
    for (const module of modules) {
      const count = getModuleRecordCount(module, workspace)
      expect(Number.isFinite(count.total), `Contador inválido en ${module}`).toBe(true)
      expect(count.total).toBeGreaterThanOrEqual(0)
      expect(count.unit.length, `Unidad vacía en ${module}`).toBeGreaterThan(0)
      expect(count.unitSingular.length, `Unidad singular vacía en ${module}`).toBeGreaterThan(0)
    }
  })

  it('usa singular con 1 y plural con 0 o más', () => {
    expect(formatRecordUnit(getModuleRecordCount('training', workspace))).toBe('ejemplo de oro')
    expect(formatRecordUnit(getModuleRecordCount('dashboard', workspace))).toBe(
      'conversaciones analizadas'
    )
    expect(formatRecordUnit({ total: 0, unit: 'registros', unitSingular: 'registro' })).toBe(
      'registros'
    )
  })

  it('el contador refleja el workspace activo', () => {
    expect(getModuleRecordCount('training', workspace).total).toBe(1)
    expect(getModuleRecordCount('corrections', workspace).total).toBe(1)
    expect(getModuleRecordCount('knowledge', workspace).total).toBe(2)
    expect(getModuleRecordCount('dashboard', workspace).total).toBe(12)
    expect(getModuleRecordCount('deploy', workspace).total).toBe(1)
    expect(getModuleRecordCount('livetraining', workspace).total).toBe(1)
  })

  it('la ficha de detalle cubre workspace y estado del módulo en los 10 módulos', () => {
    for (const module of modules) {
      const facts = getModuleDetailFacts(module, workspace)
      expect(facts.general.length, `Datos generales vacíos en ${module}`).toBeGreaterThan(0)
      expect(facts.module.length, `Estado de módulo vacío en ${module}`).toBeGreaterThan(0)
      for (const fact of [...facts.general, ...facts.module]) {
        expect(fact.label.length).toBeGreaterThan(0)
        expect(fact.value.length).toBeGreaterThan(0)
      }
    }
  })
})
