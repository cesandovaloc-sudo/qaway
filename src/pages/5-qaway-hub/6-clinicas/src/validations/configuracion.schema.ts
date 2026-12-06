import { fail, isNonEmptyString, isOptionalString, ok, type ValidationResult } from './types'
import type { Clinic } from '../clinica/types'

export type ClinicConfigPayload = Partial<Clinic> & { id?: string }

const ALLOWED_TYPES = new Set(['human', 'veterinary', 'mixed'])

export function validateClinicConfig(input: ClinicConfigPayload): ValidationResult<ClinicConfigPayload> {
  const errors: string[] = []
  if (!isNonEmptyString(input.name)) errors.push('El nombre de la clínica es obligatorio.')
  if (input.clinic_type && !ALLOWED_TYPES.has(input.clinic_type)) {
    errors.push('El tipo de clínica no es válido.')
  }
  if (!isOptionalString(input.phone)) errors.push('El teléfono debe ser texto.')
  if (!isOptionalString(input.address)) errors.push('La dirección debe ser texto.')
  if (!isOptionalString(input.timezone)) errors.push('La zona horaria debe ser texto.')
  if (errors.length > 0) return fail(errors)
  return ok({
    ...input,
    name: input.name?.trim() ?? '',
  })
}

/** Validador de módulo (cobertura de registro). */
export function validateConfiguracionModule(input: ClinicConfigPayload): ValidationResult<ClinicConfigPayload> {
  return validateClinicConfig(input)
}

