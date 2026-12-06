import { ok, type ValidationResult } from './types'

export interface ResumenSnapshot {
  clinicId: string
  patientsCount: number
  alertsCount: number
}

/**
 * El módulo Resumen es de lectura/agregación. El validador garantiza que el snapshot
 * de entrada sea coherente cuando se use para acciones derivadas del resumen.
 */
export function validateResumenSnapshot(input: ResumenSnapshot): ValidationResult<ResumenSnapshot> {
  const errors: string[] = []
  if (!input.clinicId || !input.clinicId.trim()) errors.push('El resumen requiere una clínica válida.')
  if (!Number.isFinite(input.patientsCount) || input.patientsCount < 0) {
    errors.push('El conteo de pacientes debe ser un número válido.')
  }
  if (!Number.isFinite(input.alertsCount) || input.alertsCount < 0) {
    errors.push('El conteo de alertas debe ser un número válido.')
  }
  if (errors.length > 0) return { ok: false, errors }
  return ok(input)
}

/** Validador de módulo (cobertura de registro). */
export function validateResumenModule(input: ResumenSnapshot): ValidationResult<ResumenSnapshot> {
  return validateResumenSnapshot(input)
}
