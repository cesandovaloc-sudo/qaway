export type ValidationResult<T> =
  | { ok: true; data: T }
  | { ok: false; errors: string[] }

export function ok<T>(data: T): ValidationResult<T> {
  return { ok: true, data }
}

export function fail<T = never>(errors: string[]): ValidationResult<T> {
  return { ok: false, errors }
}

export function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

export function isOptionalString(value: unknown): boolean {
  return value === undefined || value === null || typeof value === 'string'
}

export function isOptionalNumber(value: unknown): boolean {
  if (value === undefined || value === null || value === '') return true
  if (typeof value === 'number') return Number.isFinite(value)
  if (typeof value === 'string') return value.trim() !== '' && Number.isFinite(Number(value))
  return false
}

export function isIsoDate(value: unknown): boolean {
  if (typeof value !== 'string') return false
  return /^\d{4}-\d{2}-\d{2}$/.test(value)
}

export function isOptionalIsoDate(value: unknown): boolean {
  if (value === undefined || value === null || value === '') return true
  return isIsoDate(value)
}
