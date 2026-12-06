import { describe, expect, it } from 'vitest'
import { AGENTES_MODULE_LABELS, AGENTES_NAV_ORDER } from '../config/navigation'
import { AGENTES_MODULE_SLUGS, type AgentesModuleKey } from '../config/routes'
import { MODULE_VALIDATORS } from '../validations'

// Vite resuelve estos globs tambien en Vitest: candado real contra disco.
const moduleViews = import.meta.glob('../modules/*/*View.tsx')
const moduleViewContents = import.meta.glob('../modules/*/views/*.tsx')
const legacyComponents = import.meta.glob('../components/*')
const sharedShell = import.meta.glob('../shared/shell/*.tsx')

const PASCAL: Record<AgentesModuleKey, string> = {
  home: 'Inicio',
  training: 'Entrenamiento',
  playground: 'Simulador',
  stresstest: 'Estres',
  corrections: 'Correcciones',
  knowledge: 'Catalogo',
  identity: 'Identidad',
  voice: 'Voz',
  deploy: 'Despliegue',
  livetraining: 'EntrenamientoVivo',
  dashboard: 'Dashboard'
}

describe('cobertura de modulos de Agentes', () => {
  const keys = Object.keys(AGENTES_MODULE_SLUGS) as AgentesModuleKey[]

  it('cada modulo del menu tiene validador registrado', () => {
    for (const key of keys) {
      expect(MODULE_VALIDATORS[key], `Falta validador para ${key}`).toBeTypeOf('function')
      expect(AGENTES_MODULE_LABELS[key], `Falta etiqueta de menu para ${key}`).toBeTruthy()
    }
  })

  it('todo modulo visible en el menu esta cubierto', () => {
    for (const key of AGENTES_NAV_ORDER) {
      expect(MODULE_VALIDATORS[key], `Menu sin validador: ${key}`).toBeTypeOf('function')
    }
  })

  it('cada modulo tiene <Modulo>View.tsx y al menos una vista en views/', () => {
    for (const key of keys) {
      const slug = AGENTES_MODULE_SLUGS[key]
      const viewPath = `../modules/${slug}/${PASCAL[key]}View.tsx`
      expect(moduleViews[viewPath], `Falta ${viewPath}`).toBeTypeOf('function')
      const views = Object.keys(moduleViewContents).filter((file) => file.startsWith(`../modules/${slug}/views/`))
      expect(views.length, `views/ vacia en ${slug}`).toBeGreaterThan(0)
    }
  })

  it('no quedan componentes planos fuera de modules/', () => {
    expect(Object.keys(legacyComponents)).toEqual([])
    const folders = new Set(
      Object.keys(moduleViews).map((file) => file.split('/')[2])
    )
    expect([...folders].sort()).toEqual([...Object.values(AGENTES_MODULE_SLUGS)].sort())
  })

  it('el shell compartido existe para los 10 módulos', () => {
    const shell = Object.keys(sharedShell)
    expect(shell).toEqual(
      expect.arrayContaining([
        '../shared/shell/WorkspaceShell.tsx',
        '../shared/shell/ModuleHeader.tsx',
        '../shared/shell/ModuleFooter.tsx',
        '../shared/shell/ModuleDetailDrawer.tsx'
      ])
    )
  })

  it('los validadores aceptan un workspace base sin romper', () => {
    for (const key of keys) {
      const result = MODULE_VALIDATORS[key]({
        id: 'tenant-test',
        slug: 'test',
        name: 'Test',
        industry: 'Servicios',
        role: 'consultoria_ventas',
        agentName: 'Test Bot',
        tone: 'ejecutivo_formal',
        welcomeGreeting: 'Hola',
        handoverMessage: 'Derivando',
        channel: 'whatsapp',
        aiSettings: {
          enabled: true,
          provider: 'gemini',
          model: 'gemini-2.5-flash',
          mode: 'managed',
          api_key: null,
          temperature: 0.3,
          system_prompt: '',
          waba_phone_number_id: null,
          human_handoff_keywords: ['humano']
        },
        knowledgeBase: [],
        faqs: [],
        goldenExamples: [],
        correctionLogs: [],
        metrics: { totalConversations: 0, simulationsRun: 0, handoffCount: 0, complianceScore: 100 }
      })
      expect(Array.isArray(result)).toBe(true)
    }
  })
})
