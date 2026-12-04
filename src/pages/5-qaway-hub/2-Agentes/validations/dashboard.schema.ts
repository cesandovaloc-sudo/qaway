import { isNonNegative, type ValidationIssue, type WorkspaceValidator } from './types'

export const validateDashboard: WorkspaceValidator = (workspace) => {
  const issues: ValidationIssue[] = []
  const metrics = workspace.metrics
  if (!isNonNegative(metrics.totalConversations)) {
    issues.push({ field: 'metrics.totalConversations', message: 'Las conversaciones deben ser un numero no negativo.' })
  }
  if (!isNonNegative(metrics.simulationsRun)) {
    issues.push({ field: 'metrics.simulationsRun', message: 'Las simulaciones deben ser un numero no negativo.' })
  }
  if (!isNonNegative(metrics.handoffCount)) {
    issues.push({ field: 'metrics.handoffCount', message: 'Las derivaciones deben ser un numero no negativo.' })
  }
  if (!isNonNegative(metrics.complianceScore) || metrics.complianceScore > 100) {
    issues.push({ field: 'metrics.complianceScore', message: 'El compliance score debe estar entre 0 y 100.' })
  }
  return issues
}
