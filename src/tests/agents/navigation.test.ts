import { describe, expect, test } from 'vitest'
import {
  AGENTES_BASE_PATH,
  AGENTES_MODULE_SLUGS,
  AGENTES_SLUG_MODULES,
  DEFAULT_AGENTES_MODULE,
  agentesModulePath,
  isAgentesModuleSlug,
  moduleToSlug,
  resolveAgentesModuleFromPath,
  slugToModule,
  type AgentesModuleKey
} from '@/pages/5-qaway-hub/2-Agentes/config/routes'
import {
  AGENTES_MODULE_LABELS,
  AGENTES_NAV_ORDER
} from '@/pages/5-qaway-hub/2-Agentes/config/navigation'

const ALL_MODULES = Object.keys(AGENTES_MODULE_SLUGS) as AgentesModuleKey[]

describe('Agentes Studio - rutas por módulo', () => {
  test('cada módulo tiene un slug único, de dominio y sin sufijos técnicos', () => {
    const slugs = ALL_MODULES.map(moduleToSlug)

    expect(ALL_MODULES).toHaveLength(11)
    expect(new Set(slugs).size).toBe(slugs.length)
    expect(slugs.every(slug => /^[a-z0-9-]+$/.test(slug))).toBe(true)
    expect(slugs.every(slug => !/(v2|gantt|2)$/.test(slug))).toBe(true)
  })

  test('roundtrip módulo -> slug -> módulo', () => {
    for (const module of ALL_MODULES) {
      const slug = moduleToSlug(module)
      expect(slugToModule(slug)).toBe(module)
      expect(AGENTES_SLUG_MODULES[slug]).toBe(module)
    }
  })

  test('construye la URL canónica con base y slug', () => {
    expect(agentesModulePath('voice')).toBe('/hub/agentes/voz')
    expect(agentesModulePath('livetraining')).toBe('/hub/agentes/entrenamiento-vivo')

    for (const module of ALL_MODULES) {
      expect(agentesModulePath(module).startsWith(`${AGENTES_BASE_PATH}/`)).toBe(true)
    }
  })

  test('resuelve el módulo desde un deep link o pathname real', () => {
    expect(resolveAgentesModuleFromPath('/hub/agentes/voz')).toBe('voice')
    expect(resolveAgentesModuleFromPath('/hub/agentes/voz/')).toBe('voice')
    expect(resolveAgentesModuleFromPath('/hub/agentes/entrenamiento-vivo')).toBe('livetraining')
    expect(resolveAgentesModuleFromPath('/hub/agentes/voz?tab=tono')).toBe('voice')
    expect(resolveAgentesModuleFromPath('/hub/agentes/voz#pair')).toBe('voice')
    expect(resolveAgentesModuleFromPath('/hub/agentes')).toBe(DEFAULT_AGENTES_MODULE)
    expect(resolveAgentesModuleFromPath('/hub/agentes/no-existe')).toBe(DEFAULT_AGENTES_MODULE)
    expect(resolveAgentesModuleFromPath('/otra-ruta')).toBe(DEFAULT_AGENTES_MODULE)
    expect(resolveAgentesModuleFromPath(null)).toBe(DEFAULT_AGENTES_MODULE)
  })

  test('distingue slugs válidos de inválidos', () => {
    expect(isAgentesModuleSlug('simulador')).toBe(true)
    expect(isAgentesModuleSlug('no-existe')).toBe(false)
    expect(isAgentesModuleSlug(undefined)).toBe(false)
    expect(isAgentesModuleSlug(42)).toBe(false)
  })

  test('el menú no repite módulos y todos tienen etiqueta', () => {
    expect(new Set(AGENTES_NAV_ORDER).size).toBe(AGENTES_NAV_ORDER.length)
    expect(AGENTES_NAV_ORDER).not.toContain('dashboard')

    for (const module of AGENTES_NAV_ORDER) {
      expect(ALL_MODULES).toContain(module)
      expect(AGENTES_MODULE_LABELS[module]).toBeTruthy()
    }
  })
})
