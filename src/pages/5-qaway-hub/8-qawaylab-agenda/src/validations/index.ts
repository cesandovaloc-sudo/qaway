import { validateInicioPayload, type ValidationResult } from './inicio.schema'
import { validateEventTypePayload, validateSchedulePayload } from './panel.schema'
import { validateBookingPayload } from './reservas.schema'
import { validateManageBookingPayload } from './gestion.schema'

export type ModuleValidator = (payload: unknown) => ValidationResult

/**
 * Registro obligatorio 100% de módulos reales en src/modules/.
 * Verificado automáticamente por src/tests/moduleCoverage.test.ts.
 */
export const MODULE_VALIDATORS: Record<string, ModuleValidator> = {
  inicio: validateInicioPayload,
  panel: validateEventTypePayload,
  reservas: validateBookingPayload,
  gestion: validateManageBookingPayload,
}

export const VALIDATION_EXEMPT_MODULES = new Set<string>([])

export {
  validateInicioPayload,
  validateEventTypePayload,
  validateSchedulePayload,
  validateBookingPayload,
  validateManageBookingPayload,
}
export type { ValidationResult }
