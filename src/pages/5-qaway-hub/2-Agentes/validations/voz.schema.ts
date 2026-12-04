import { isTemperature, type ValidationIssue, type WorkspaceValidator } from './types'

const TONES = ['ejecutivo_formal', 'cercano_empatico', 'dinamico_innovador', 'clinico_profesional']
const CHANNELS = ['whatsapp', 'web']

export const validateVoz: WorkspaceValidator = (workspace) => {
  const issues: ValidationIssue[] = []
  if (!TONES.includes(workspace.tone)) issues.push({ field: 'tone', message: 'El arquetipo de voz no es valido.' })
  if (!CHANNELS.includes(workspace.channel)) issues.push({ field: 'channel', message: 'El canal no es valido.' })
  if (!isTemperature(workspace.aiSettings.temperature)) {
    issues.push({ field: 'aiSettings.temperature', message: 'La temperatura debe estar entre 0 y 1.' })
  }
  return issues
}
