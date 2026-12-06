import type { AgentesModuleKey } from '../config/routes'
import type { TenantAgentWorkspace } from '../types/agent.types'
import type { ValidationIssue, WorkspaceValidator } from './types'
import { validateEntrenamiento } from './entrenamiento.schema'
import { validateSimulador } from './simulador.schema'
import { validateEstres } from './estres.schema'
import { validateCorrecciones } from './correcciones.schema'
import { validateCatalogo } from './catalogo.schema'
import { validateIdentidad } from './identidad.schema'
import { validateVoz } from './voz.schema'
import { validateDespliegue } from './despliegue.schema'
import { validateEntrenamientoVivo } from './entrenamiento-vivo.schema'
import { validateDashboard } from './dashboard.schema'
import { validateInicio } from './inicio.schema'

/** Candado de cobertura: todo modulo real debe estar registrado aqui. */
export const MODULE_VALIDATORS: Record<AgentesModuleKey, WorkspaceValidator> = {
  home: validateInicio,
  training: validateEntrenamiento,
  playground: validateSimulador,
  stresstest: validateEstres,
  corrections: validateCorrecciones,
  knowledge: validateCatalogo,
  identity: validateIdentidad,
  voice: validateVoz,
  deploy: validateDespliegue,
  livetraining: validateEntrenamientoVivo,
  dashboard: validateDashboard
}

export interface ValidationReport {
  ok: boolean
  issues: ValidationIssue[]
}

export function validateModule(module: AgentesModuleKey, workspace: TenantAgentWorkspace): ValidationReport {
  const issues = MODULE_VALIDATORS[module](workspace)
  return { ok: issues.length === 0, issues }
}

export function validateWorkspace(workspace: TenantAgentWorkspace): ValidationReport {
  const issues = (Object.keys(MODULE_VALIDATORS) as AgentesModuleKey[]).flatMap((module) =>
    MODULE_VALIDATORS[module](workspace)
  )
  return { ok: issues.length === 0, issues }
}

export type { ValidationIssue, WorkspaceValidator }
