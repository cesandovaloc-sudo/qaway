import { fail, isNonEmptyString, isOptionalString, ok, type ValidationResult } from './types'
import type { Reminder } from '../clinica/types'

export type ReminderPayload = Partial<Reminder> & { clinic_id?: string }

const ALLOWED_TYPES = new Set(['vaccine', 'follow_up', 'medication', 'visit'])
const ALLOWED_CHANNELS = new Set(['email', 'whatsapp'])
const ALLOWED_STATUS = new Set(['pending', 'sent', 'failed'])

export function validateReminder(input: ReminderPayload): ValidationResult<ReminderPayload> {
  const errors: string[] = []
  if (!isNonEmptyString(input.patient_id)) errors.push('El recordatorio debe estar asociado a un paciente.')
  if (!isNonEmptyString(input.title)) errors.push('El título del recordatorio es obligatorio.')
  if (!isNonEmptyString(input.send_at)) errors.push('La fecha/hora de envío del recordatorio es obligatoria.')
  if (input.rtype && !ALLOWED_TYPES.has(input.rtype)) errors.push('El tipo de recordatorio no es válido.')
  if (input.channel && !ALLOWED_CHANNELS.has(input.channel)) errors.push('El canal del recordatorio no es válido.')
  if (input.status && !ALLOWED_STATUS.has(input.status)) errors.push('El estado del recordatorio no es válido.')
  if (!isOptionalString(input.message)) errors.push('El mensaje del recordatorio debe ser texto.')
  if (input.send_at && typeof input.send_at === 'string') {
    const d = new Date(input.send_at)
    if (Number.isNaN(d.getTime())) errors.push('La fecha/hora de envío no es válida.')
  }
  if (errors.length > 0) return fail(errors)
  return ok({
    ...input,
    title: input.title?.trim() ?? '',
  })
}

/** Validador de módulo (cobertura de registro). */
export function validateRecordatoriosModule(input: ReminderPayload): ValidationResult<ReminderPayload> {
  return validateReminder(input)
}

