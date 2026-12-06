import type { ValidationResult } from './inicio.schema'

export interface ManageBookingPayload {
  token: string
  action: 'cancel' | 'reschedule'
  newStart?: string
  durationMinutes?: number
}

export function validateManageBookingPayload(payload: unknown): ValidationResult<ManageBookingPayload> {
  if (!payload || typeof payload !== 'object') {
    return { valid: false, errors: ['La solicitud de gestión es inválida.'] }
  }
  const obj = payload as Record<string, unknown>
  const errors: string[] = []

  if (typeof obj.token !== 'string' || !obj.token.trim()) {
    errors.push('El token de gestión es obligatorio.')
  }
  if (obj.action !== 'cancel' && obj.action !== 'reschedule') {
    errors.push('La acción debe ser "cancel" o "reschedule".')
  }
  if (obj.action === 'reschedule') {
    if (typeof obj.newStart !== 'string' || Number.isNaN(Date.parse(obj.newStart))) {
      errors.push('La nueva fecha de inicio es inválida.')
    }
  }

  return errors.length > 0
    ? { valid: false, errors }
    : { valid: true, errors: [], data: obj as unknown as ManageBookingPayload }
}
