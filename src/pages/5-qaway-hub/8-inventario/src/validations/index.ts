export interface ValidationResult<T = Record<string, unknown>> {
  ok: boolean
  data?: T
  errors: string[]
}

export type ModuleValidator = (payload: unknown) => ValidationResult

function isNonEmptyRecord(payload: unknown): payload is Record<string, unknown> {
  return typeof payload === 'object' && payload !== null && !Array.isArray(payload)
}

function isEmptyValue(value: unknown): boolean {
  return value === undefined || value === null || (typeof value === 'string' && value.trim() === '')
}

function makeBaseValidator(moduleName: string, requiredFields: string[] = []): ModuleValidator {
  return (payload: unknown): ValidationResult => {
    if (!isNonEmptyRecord(payload)) {
      return { ok: false, errors: [`[${moduleName}] El payload debe ser un objeto válido.`] }
    }
    const errors: string[] = []
    for (const field of requiredFields) {
      if (isEmptyValue(payload[field])) {
        errors.push(`[${moduleName}] El campo "${field}" es obligatorio.`)
      }
    }
    return errors.length === 0 ? { ok: true, data: payload, errors: [] } : { ok: false, errors }
  }
}

/**
 * Campos obligatorios por módulo. Es la única fuente de verdad: alimenta tanto
 * la validación de escrituras completas (create/save) como la de escrituras
 * parciales (update/upsert), que solo exige los campos efectivamente presentes.
 */
export const MODULE_REQUIRED_FIELDS: Record<string, readonly string[]> = {
  dashboard: [],
  products: ['name'],
  categories: ['name'],
  movements: ['product_id', 'quantity'],
  sedes: ['name'],
  clientes: ['name'],
  catalogos: ['name'],
  precios: ['name'],
  'precios-panel': [],
  paquetes: ['name'],
  kits: ['name'],
  cotizaciones: [],
  ventas: [],
  'punto-de-venta': [],
  'registro-ventas': [],
  'pedidos-web': [],
  pedidos: [],
  compras: [],
  proveedores: ['name'],
  'ordenes-compra': [],
  'compras-panel': [],
  promociones: ['name'],
  liquidaciones: [],
  caja: ['amount'],
  gastos: ['amount'],
  contabilidad: [],
  reportes: [],
  config: [],
  'config-enlaces': [],
  captura: [],
}

/**
 * Registro centralizado del 100% de validadores de módulo.
 * Candado verificado por `src/tests/moduleCoverage.test.ts`.
 */
export const MODULE_VALIDATORS: Record<string, ModuleValidator> = Object.fromEntries(
  Object.entries(MODULE_REQUIRED_FIELDS).map(([moduleKey, requiredFields]) => [
    moduleKey,
    makeBaseValidator(moduleKey, [...requiredFields]),
  ]),
)

export const VALIDATION_EXEMPT_MODULES: readonly string[] = []

export function validateModulePayload(moduleKey: string, payload: unknown): ValidationResult {
  const validator = MODULE_VALIDATORS[moduleKey]
  if (!validator) {
    return { ok: false, errors: [`No existe validador registrado para el módulo "${moduleKey}".`] }
  }
  return validator(payload)
}

export function assertValidModulePayload(moduleKey: string, payload: unknown): void {
  const result = validateModulePayload(moduleKey, payload)
  if (!result.ok) {
    throw new Error(result.errors.join(' '))
  }
}

/**
 * Valida una escritura parcial (update/upsert): el payload debe ser un objeto
 * con datos y, si incluye un campo obligatorio del módulo, no puede venir vacío.
 * Los campos ausentes se omiten a propósito porque no se reescriben en la BD.
 */
export function validateModulePatch(moduleKey: string, patch: unknown): ValidationResult {
  if (!(moduleKey in MODULE_REQUIRED_FIELDS)) {
    return { ok: false, errors: [`No existe validador registrado para el módulo "${moduleKey}".`] }
  }
  if (!isNonEmptyRecord(patch)) {
    return { ok: false, errors: [`[${moduleKey}] La actualización debe ser un objeto válido.`] }
  }
  if (Object.keys(patch).length === 0) {
    return { ok: false, errors: [`[${moduleKey}] La actualización no contiene cambios.`] }
  }
  const errors: string[] = []
  for (const field of MODULE_REQUIRED_FIELDS[moduleKey] ?? []) {
    if (field in patch && isEmptyValue(patch[field])) {
      errors.push(`[${moduleKey}] El campo "${field}" no puede quedar vacío.`)
    }
  }
  return errors.length === 0 ? { ok: true, data: patch, errors: [] } : { ok: false, errors }
}

export function assertValidModulePatch(moduleKey: string, patch: unknown): void {
  const result = validateModulePatch(moduleKey, patch)
  if (!result.ok) {
    throw new Error(result.errors.join(' '))
  }
}
