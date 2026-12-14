export type { ValidationResult } from './types'
export { ok, fail } from './types'

export { validateOwner, validatePatient, validateConsultation, validatePrescription, validateAllergy, validatePacientesModule } from './pacientes.schema'
export type { OwnerPayload, PatientPayload, ConsultationPayload, PrescriptionPayload, AllergyPayload } from './pacientes.schema'

export { validateVaccination, validateVacunasModule } from './vacunas.schema'
export type { VaccinationPayload } from './vacunas.schema'

export { validateReminder, validateRecordatoriosModule } from './recordatorios.schema'
export type { ReminderPayload } from './recordatorios.schema'

export { validateClinicConfig, validateConfiguracionModule } from './configuracion.schema'
export type { ClinicConfigPayload } from './configuracion.schema'

export { validateResumenSnapshot, validateResumenModule } from './resumen.schema'
export type { ResumenSnapshot } from './resumen.schema'

export { validateCitasModule } from './citas.schema'
export { validateCobrosModule } from './cobros.schema'

import { validatePacientesModule } from './pacientes.schema'
import { validateVacunasModule } from './vacunas.schema'
import { validateRecordatoriosModule } from './recordatorios.schema'
import { validateConfiguracionModule } from './configuracion.schema'
import { validateResumenModule } from './resumen.schema'
import { validateCitasModule } from './citas.schema'
import { validateCobrosModule } from './cobros.schema'

/**
 * Registro maestro que garantiza cobertura 100% de módulos en `src/modules/`.
 * Si se crea un módulo nuevo de negocio, debe registrarse aquí (validado por `moduleCoverage.test.ts`).
 */
export const MODULE_VALIDATORS = {
  resumen: validateResumenModule,
  pacientes: validatePacientesModule,
  vacunas: validateVacunasModule,
  recordatorios: validateRecordatoriosModule,
  configuracion: validateConfiguracionModule,
  citas: validateCitasModule,
  cobros: validateCobrosModule,
} as const

export type ModuleValidatorKey = keyof typeof MODULE_VALIDATORS
