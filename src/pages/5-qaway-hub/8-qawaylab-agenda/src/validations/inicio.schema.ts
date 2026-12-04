export interface ValidationResult<T = unknown> {
  valid: boolean
  errors: string[]
  data?: T
}

export interface InicioFilterPayload {
  search?: string
}

export function validateInicioPayload(payload: unknown): ValidationResult<InicioFilterPayload> {
  if (!payload || typeof payload !== 'object') {
    return { valid: true, errors: [], data: {} }
  }
  const obj = payload as Record<string, unknown>
  if (obj.search !== undefined && typeof obj.search !== 'string') {
    return { valid: false, errors: ['El filtro de búsqueda debe ser texto.'] }
  }
  return { valid: true, errors: [], data: obj as InicioFilterPayload }
}
