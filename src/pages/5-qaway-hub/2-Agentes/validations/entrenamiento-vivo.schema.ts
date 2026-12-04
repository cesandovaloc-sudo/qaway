import { type ValidationIssue, type WorkspaceValidator } from './types'

export const validateEntrenamientoVivo: WorkspaceValidator = (workspace) => {
  const issues: ValidationIssue[] = []
  if (workspace.aiSettings.trainingMode !== undefined && typeof workspace.aiSettings.trainingMode !== 'boolean') {
    issues.push({ field: 'aiSettings.trainingMode', message: 'El modo entrenamiento debe ser booleano.' })
  }
  if (workspace.aiSettings.supervisorIds !== undefined && !Array.isArray(workspace.aiSettings.supervisorIds)) {
    issues.push({ field: 'aiSettings.supervisorIds', message: 'Los supervisores deben ser una lista.' })
  }
  return issues
}
