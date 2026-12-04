import { isNonEmpty, type ValidationIssue, type WorkspaceValidator } from './types'

const STATUS = ['pendiente', 'aplicado']

export const validateCorrecciones: WorkspaceValidator = (workspace) => {
  const issues: ValidationIssue[] = []
  workspace.correctionLogs.forEach((log, index) => {
    if (!isNonEmpty(log.userQuery)) {
      issues.push({ field: `correctionLogs[${index}].userQuery`, message: 'La consulta original es obligatoria.' })
    }
    if (!isNonEmpty(log.humanCorrection)) {
      issues.push({ field: `correctionLogs[${index}].humanCorrection`, message: 'La correccion humana es obligatoria.' })
    }
    if (!STATUS.includes(log.status)) {
      issues.push({ field: `correctionLogs[${index}].status`, message: 'El estado de la correccion no es valido.' })
    }
  })
  return issues
}
