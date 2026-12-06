import { fail, isNonEmptyString, isOptionalIsoDate, isOptionalString, ok, type ValidationResult } from './types'
import type { Vaccination } from '../clinica/types'

export type VaccinationPayload = Partial<Vaccination> & { clinic_id?: string }

export function validateVaccination(input: VaccinationPayload): ValidationResult<VaccinationPayload> {
  const errors: string[] = []
  if (!isNonEmptyString(input.patient_id)) errors.push('La vacuna debe estar asociada a un paciente.')
  if (!isNonEmptyString(input.vaccine_name)) errors.push('El nombre de la vacuna es obligatorio.')
  if (!isOptionalIsoDate(input.administered_date)) errors.push('La fecha de aplicación debe tener formato YYYY-MM-DD.')
  if (!isOptionalIsoDate(input.next_due_date)) errors.push('La fecha del próximo refuerzo debe tener formato YYYY-MM-DD.')
  if (!isOptionalString(input.batch_number)) errors.push('El lote debe ser texto.')
  if (!isOptionalString(input.notes)) errors.push('Las notas deben ser texto.')
  if (
    typeof input.administered_date === 'string' &&
    typeof input.next_due_date === 'string' &&
    input.administered_date &&
    input.next_due_date &&
    input.next_due_date < input.administered_date
  ) {
    errors.push('La fecha del próximo refuerzo no puede ser anterior a la fecha de aplicación.')
  }
  if (errors.length > 0) return fail(errors)
  return ok({
    ...input,
    vaccine_name: input.vaccine_name?.trim() ?? '',
    batch_number: typeof input.batch_number === 'string' ? input.batch_number.trim() : input.batch_number ?? null,
  })
}

/** Validador de módulo (cobertura de registro). */
export function validateVacunasModule(input: VaccinationPayload): ValidationResult<VaccinationPayload> {
  return validateVaccination(input)
}

