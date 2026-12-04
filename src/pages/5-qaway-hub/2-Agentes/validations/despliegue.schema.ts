import { type ValidationIssue, type WorkspaceValidator } from './types'

const CHANNELS = ['whatsapp', 'web']

export const validateDespliegue: WorkspaceValidator = (workspace) => {
  const issues: ValidationIssue[] = []
  if (!CHANNELS.includes(workspace.channel)) issues.push({ field: 'channel', message: 'El canal de despliegue no es valido.' })
  const phoneId = workspace.aiSettings.waba_phone_number_id
  if (phoneId !== null && !/^[0-9]{6,20}$/.test(phoneId)) {
    issues.push({ field: 'aiSettings.waba_phone_number_id', message: 'El Phone Number ID debe ser numerico (6-20 digitos).' })
  }
  const verifyToken = workspace.aiSettings.waba_verify_token
  if (verifyToken !== undefined && verifyToken !== null && verifyToken.trim().length > 0 && verifyToken.trim().length < 8) {
    issues.push({ field: 'aiSettings.waba_verify_token', message: 'El Verify Token debe tener al menos 8 caracteres o quedar vacio.' })
  }
  return issues
}
