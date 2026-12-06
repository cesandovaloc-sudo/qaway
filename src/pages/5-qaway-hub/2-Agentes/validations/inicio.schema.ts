import type { ValidationIssue, WorkspaceValidator } from './types'

export const validateInicio: WorkspaceValidator = (workspace) => {
  const issues: ValidationIssue[] = []
  if (!workspace.name || !workspace.name.trim()) {
    issues.push({ field: 'name', message: 'El nombre de la marca es obligatorio.' })
  }
  if (!workspace.agentName || !workspace.agentName.trim()) {
    issues.push({ field: 'agentName', message: 'El nombre del agente es obligatorio.' })
  }
  return issues
}
