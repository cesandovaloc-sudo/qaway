import { isNonEmpty, isTemperature, type ValidationIssue, type WorkspaceValidator } from './types'

const ROLES = ['consultoria_ventas', 'soporte_tecnico', 'agendamiento_citas', 'calificacion_leads', 'atencion_general']
const TONES = ['ejecutivo_formal', 'cercano_empatico', 'dinamico_innovador', 'clinico_profesional']

export const validateIdentidad: WorkspaceValidator = (workspace) => {
  const issues: ValidationIssue[] = []
  if (!isNonEmpty(workspace.name)) issues.push({ field: 'name', message: 'El nombre de la marca es obligatorio.' })
  if (!isNonEmpty(workspace.slug)) issues.push({ field: 'slug', message: 'El slug de la marca es obligatorio.' })
  if (!isNonEmpty(workspace.agentName)) issues.push({ field: 'agentName', message: 'El nombre del agente es obligatorio.' })
  if (!ROLES.includes(workspace.role)) issues.push({ field: 'role', message: 'El rol del agente no es valido.' })
  if (!TONES.includes(workspace.tone)) issues.push({ field: 'tone', message: 'El tono del agente no es valido.' })
  if (!isTemperature(workspace.aiSettings.temperature)) {
    issues.push({ field: 'aiSettings.temperature', message: 'La temperatura debe estar entre 0 y 1.' })
  }
  return issues
}
