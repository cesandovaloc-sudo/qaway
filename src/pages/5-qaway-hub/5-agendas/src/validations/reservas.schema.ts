import type { ValidationResult } from './inicio.schema'

export interface BookingCreatePayload {
  business_id: string
  event_type_id: string
  customer_name: string
  customer_email: string
  customer_phone?: string | null
  start_at: string
  end_at: string
}

export function validateBookingPayload(payload: unknown): ValidationResult<BookingCreatePayload> {
  if (!payload || typeof payload !== 'object') {
    return { valid: false, errors: ['Los datos de reserva son obligatorios.'] }
  }
  const obj = payload as Record<string, unknown>
  const errors: string[] = []

  if (typeof obj.business_id !== 'string' || !obj.business_id.trim()) {
    errors.push('El negocio es obligatorio.')
  }
  if (typeof obj.event_type_id !== 'string' || !obj.event_type_id.trim()) {
    errors.push('El tipo de evento es obligatorio.')
  }
  if (typeof obj.customer_name !== 'string' || obj.customer_name.trim().length < 2) {
    errors.push('El nombre del cliente debe tener al menos 2 caracteres.')
  }
  if (
    typeof obj.customer_email !== 'string' ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(obj.customer_email.trim())
  ) {
    errors.push('El correo electrónico del cliente no es válido.')
  }
  if (typeof obj.start_at !== 'string' || Number.isNaN(Date.parse(obj.start_at))) {
    errors.push('La fecha de inicio de la cita es inválida.')
  }
  if (typeof obj.end_at !== 'string' || Number.isNaN(Date.parse(obj.end_at))) {
    errors.push('La fecha de fin de la cita es inválida.')
  }

  return errors.length > 0
    ? { valid: false, errors }
    : { valid: true, errors: [], data: obj as unknown as BookingCreatePayload }
}
