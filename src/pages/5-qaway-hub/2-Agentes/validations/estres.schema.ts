import { isNonEmpty, isTemperature, type ValidationIssue, type WorkspaceValidator } from './types'

export const validateEstres: WorkspaceValidator = (workspace) => {
  const issues: ValidationIssue[] = []
  const settings = workspace.aiSettings
  if (!isNonEmpty(settings.model)) issues.push({ field: 'aiSettings.model', message: 'El modelo es obligatorio para ejecutar pruebas.' })
  if (!isTemperature(settings.temperature)) {
    issues.push({ field: 'aiSettings.temperature', message: 'La temperatura debe estar entre 0 y 1.' })
  }
  if (!isNonEmpty(workspace.handoverMessage)) {
    issues.push({ field: 'handoverMessage', message: 'El mensaje de derivacion humana es obligatorio.' })
  }
  return issues
}
