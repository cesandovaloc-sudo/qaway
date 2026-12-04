import { isNonEmpty, isTemperature, type ValidationIssue, type WorkspaceValidator } from './types'

const PROVIDERS = ['gemini', 'openai', 'anthropic']

export const validateSimulador: WorkspaceValidator = (workspace) => {
  const issues: ValidationIssue[] = []
  const settings = workspace.aiSettings
  if (!PROVIDERS.includes(settings.provider)) {
    issues.push({ field: 'aiSettings.provider', message: 'El proveedor del modelo no es valido.' })
  }
  if (!isNonEmpty(settings.model)) issues.push({ field: 'aiSettings.model', message: 'El modelo es obligatorio.' })
  if (!isTemperature(settings.temperature)) {
    issues.push({ field: 'aiSettings.temperature', message: 'La temperatura debe estar entre 0 y 1.' })
  }
  if (!Array.isArray(settings.human_handoff_keywords)) {
    issues.push({ field: 'aiSettings.human_handoff_keywords', message: 'Las palabras de derivacion deben ser una lista.' })
  }
  return issues
}
