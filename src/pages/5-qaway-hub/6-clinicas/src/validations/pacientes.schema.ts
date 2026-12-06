import { fail, isNonEmptyString, isOptionalIsoDate, isOptionalNumber, isOptionalString, ok, type ValidationResult } from './types'
import type { Owner, Patient, Prescription, Allergy } from '../clinica/types'

export type OwnerPayload = Partial<Owner> & { clinic_id?: string }
export type PatientPayload = Partial<Patient> & { clinic_id?: string }
export type ConsultationPayload = Record<string, unknown> & { clinic_id?: string; patient_id?: string }
export type PrescriptionPayload = Partial<Prescription> & { clinic_id?: string }
export type AllergyPayload = Partial<Allergy> & { clinic_id?: string; severity?: string | null }

export function validateOwner(input: OwnerPayload): ValidationResult<OwnerPayload> {
  const errors: string[] = []
  if (!isNonEmptyString(input.full_name)) errors.push('El nombre del responsable es obligatorio.')
  if (!isOptionalString(input.email)) errors.push('El email del responsable debe ser texto.')
  if (!isOptionalString(input.phone)) errors.push('El teléfono del responsable debe ser texto.')
  if (input.email && typeof input.email === 'string' && input.email.trim()) {
    const email = input.email.trim()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.push('El email del responsable no tiene un formato válido.')
  }
  if (errors.length > 0) return fail(errors)
  return ok({
    ...input,
    full_name: input.full_name?.trim() ?? '',
    email: typeof input.email === 'string' ? input.email.trim() : input.email ?? null,
    phone: typeof input.phone === 'string' ? input.phone.trim() : input.phone ?? null,
  })
}

export function validatePatient(input: PatientPayload): ValidationResult<PatientPayload> {
  const errors: string[] = []
  if (!isNonEmptyString(input.first_name)) errors.push('El nombre del paciente es obligatorio.')
  if (input.patient_type !== 'animal' && input.patient_type !== 'human') {
    errors.push('El tipo de paciente debe ser "human" o "animal".')
  }
  if (!isOptionalString(input.last_name)) errors.push('El apellido debe ser texto.')
  if (!isOptionalString(input.species)) errors.push('La especie debe ser texto.')
  if (!isOptionalString(input.breed)) errors.push('La raza debe ser texto.')
  if (!isOptionalString(input.gender)) errors.push('El género debe ser texto.')
  if (!isOptionalString(input.microchip_number)) errors.push('El microchip debe ser texto.')
  if (!isOptionalString(input.document_id)) errors.push('El documento debe ser texto.')
  if (!isOptionalIsoDate(input.birth_date)) errors.push('La fecha de nacimiento debe tener formato YYYY-MM-DD.')
  if (!isOptionalNumber(input.weight_kg)) errors.push('El peso debe ser numérico.')
  if (errors.length > 0) return fail(errors)
  return ok({
    ...input,
    first_name: input.first_name?.trim() ?? '',
    last_name: typeof input.last_name === 'string' ? input.last_name.trim() : input.last_name ?? null,
    species: typeof input.species === 'string' ? input.species.trim() : input.species ?? null,
    breed: typeof input.breed === 'string' ? input.breed.trim() : input.breed ?? null,
    gender: typeof input.gender === 'string' ? input.gender.trim() : input.gender ?? null,
    microchip_number: typeof input.microchip_number === 'string' ? input.microchip_number.trim() : input.microchip_number ?? null,
    document_id: typeof input.document_id === 'string' ? input.document_id.trim() : input.document_id ?? null,
  })
}

export function validateConsultation(input: ConsultationPayload): ValidationResult<ConsultationPayload> {
  const errors: string[] = []
  if (!isNonEmptyString(input.patient_id)) errors.push('La consulta debe estar asociada a un paciente.')
  if (!isOptionalString(input.subjective)) errors.push('El campo subjetivo debe ser texto.')
  if (!isOptionalString(input.objective)) errors.push('El campo objetivo debe ser texto.')
  if (!isOptionalString(input.assessment)) errors.push('El campo análisis debe ser texto.')
  if (!isOptionalString(input.plan)) errors.push('El campo plan debe ser texto.')
  if (!isOptionalNumber(input.weight_kg)) errors.push('El peso debe ser numérico.')
  if (!isOptionalNumber(input.temperature)) errors.push('La temperatura debe ser numérica.')
  if (!isOptionalNumber(input.heart_rate)) errors.push('La frecuencia cardiaca debe ser numérica.')
  if (!isOptionalNumber(input.respiratory_rate)) errors.push('La frecuencia respiratoria debe ser numérica.')
  const hasContent = [input.subjective, input.objective, input.assessment, input.plan].some(
    (v) => typeof v === 'string' && v.trim().length > 0,
  )
  if (!hasContent) errors.push('La consulta debe incluir al menos una nota SOAP (S, O, A o P).')
  if (errors.length > 0) return fail(errors)
  return ok(input)
}

export function validatePrescription(input: PrescriptionPayload): ValidationResult<PrescriptionPayload> {
  const errors: string[] = []
  if (!isNonEmptyString(input.patient_id)) errors.push('La receta debe estar asociada a un paciente.')
  if (!isNonEmptyString(input.medication_name)) errors.push('El nombre del medicamento es obligatorio.')
  if (!isOptionalString(input.dosage)) errors.push('La dosis debe ser texto.')
  if (!isOptionalString(input.frequency)) errors.push('La frecuencia debe ser texto.')
  if (!isOptionalString(input.duration)) errors.push('La duración debe ser texto.')
  if (!isOptionalString(input.instructions)) errors.push('Las indicaciones deben ser texto.')
  if (errors.length > 0) return fail(errors)
  return ok({
    ...input,
    medication_name: input.medication_name?.trim() ?? '',
  })
}

export function validateAllergy(input: AllergyPayload): ValidationResult<AllergyPayload> {
  const errors: string[] = []
  const allowed = new Set(['mild', 'moderate', 'severe', 'life-threatening', '', null, undefined])
  if (!isNonEmptyString(input.patient_id)) errors.push('La alergia debe estar asociada a un paciente.')
  if (!isNonEmptyString(input.allergen)) errors.push('El alérgeno es obligatorio.')
  if (!allowed.has(input.severity as string | null | undefined)) {
    errors.push('La severidad de la alergia no es válida.')
  }
  if (!isOptionalString(input.reaction_description)) errors.push('La descripción de reacción debe ser texto.')
  if (errors.length > 0) return fail(errors)
  return ok({
    ...input,
    allergen: input.allergen?.trim() ?? '',
  })
}

/** Validador de módulo (cobertura de registro). */
export function validatePacientesModule(input: PatientPayload): ValidationResult<PatientPayload> {
  return validatePatient(input)
}


