import type { ValidationResult } from './inicio.schema'

export interface EventTypePayload {
  title: string
  slug?: string
  duration_minutes: number
  buffer_minutes?: number | null
  price?: number | string | null
  currency?: string | null
}

export interface SchedulePayload {
  business_id: string
  day_of_week: number
  start_time: string
  end_time: string
}

export function validateEventTypePayload(payload: unknown): ValidationResult<EventTypePayload> {
  if (!payload || typeof payload !== 'object') {
    return { valid: false, errors: ['El servicio debe ser un objeto válido.'] }
  }
  const obj = payload as Record<string, unknown>
  const errors: string[] = []

  if (typeof obj.title !== 'string' || !obj.title.trim()) {
    errors.push('El título del servicio es obligatorio.')
  }
  const duration = Number(obj.duration_minutes)
  if (!Number.isFinite(duration) || duration <= 0 || duration > 720) {
    errors.push('La duración debe estar entre 1 y 720 minutos.')
  }
  if (obj.buffer_minutes !== undefined && obj.buffer_minutes !== null) {
    const buffer = Number(obj.buffer_minutes)
    if (!Number.isFinite(buffer) || buffer < 0 || buffer > 240) {
      errors.push('El buffer debe estar entre 0 y 240 minutos.')
    }
  }
  if (obj.price !== undefined && obj.price !== null && obj.price !== '') {
    const price = Number(obj.price)
    if (!Number.isFinite(price) || price < 0) {
      errors.push('El precio no puede ser negativo.')
    }
  }

  return errors.length > 0
    ? { valid: false, errors }
    : { valid: true, errors: [], data: obj as unknown as EventTypePayload }
}

export function validateSchedulePayload(payload: unknown): ValidationResult<SchedulePayload> {
  if (!payload || typeof payload !== 'object') {
    return { valid: false, errors: ['El horario debe ser un objeto válido.'] }
  }
  const obj = payload as Record<string, unknown>
  const errors: string[] = []
  const day = Number(obj.day_of_week)

  if (!Number.isInteger(day) || day < 0 || day > 6) {
    errors.push('El día de la semana debe estar entre 0 y 6.')
  }
  if (typeof obj.start_time !== 'string' || !/^\d{2}:\d{2}/.test(obj.start_time)) {
    errors.push('La hora de inicio es inválida (formato HH:MM).')
  }
  if (typeof obj.end_time !== 'string' || !/^\d{2}:\d{2}/.test(obj.end_time)) {
    errors.push('La hora de fin es inválida (formato HH:MM).')
  }
  if (
    typeof obj.start_time === 'string' &&
    typeof obj.end_time === 'string' &&
    obj.start_time >= obj.end_time
  ) {
    errors.push('La hora de fin debe ser posterior a la hora de inicio.')
  }

  return errors.length > 0
    ? { valid: false, errors }
    : { valid: true, errors: [], data: obj as unknown as SchedulePayload }
}
