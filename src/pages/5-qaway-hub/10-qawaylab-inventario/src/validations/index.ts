export interface ValidationResult<T = Record<string, unknown>> {
  ok: boolean
  data?: T
  errors: string[]
}

export type ModuleValidator = (payload: unknown) => ValidationResult

function isNonEmptyRecord(payload: unknown): payload is Record<string, unknown> {
  return typeof payload === 'object' && payload !== null && !Array.isArray(payload)
}

function makeBaseValidator(moduleName: string, requiredFields: string[] = []): ModuleValidator {
  return (payload: unknown): ValidationResult => {
    if (!isNonEmptyRecord(payload)) {
      return { ok: false, errors: [`[${moduleName}] El payload debe ser un objeto válido.`] }
    }
    const errors: string[] = []
    for (const field of requiredFields) {
      const value = payload[field]
      if (value === undefined || value === null || (typeof value === 'string' && value.trim() === '')) {
        errors.push(`[${moduleName}] El campo "${field}" es obligatorio.`)
      }
    }
    return errors.length === 0 ? { ok: true, data: payload, errors: [] } : { ok: false, errors }
  }
}

/**
 * Registro centralizado del 100% de validadores de módulo.
 * Candado verificado por `src/tests/moduleCoverage.test.ts`.
 */
export const MODULE_VALIDATORS: Record<string, ModuleValidator> = {
  dashboard: makeBaseValidator('dashboard'),
  products: makeBaseValidator('products', ['name']),
  categories: makeBaseValidator('categories', ['name']),
  movements: makeBaseValidator('movements', ['product_id', 'quantity']),
  sedes: makeBaseValidator('sedes', ['name']),
  clientes: makeBaseValidator('clientes', ['name']),
  catalogos: makeBaseValidator('catalogos', ['name']),
  precios: makeBaseValidator('precios', ['name']),
  'precios-panel': makeBaseValidator('precios-panel'),
  paquetes: makeBaseValidator('paquetes', ['name']),
  kits: makeBaseValidator('kits', ['name']),
  cotizaciones: makeBaseValidator('cotizaciones'),
  ventas: makeBaseValidator('ventas'),
  'punto-de-venta': makeBaseValidator('punto-de-venta'),
  'registro-ventas': makeBaseValidator('registro-ventas'),
  'pedidos-web': makeBaseValidator('pedidos-web'),
  pedidos: makeBaseValidator('pedidos'),
  compras: makeBaseValidator('compras'),
  proveedores: makeBaseValidator('proveedores', ['name']),
  'ordenes-compra': makeBaseValidator('ordenes-compra'),
  'compras-panel': makeBaseValidator('compras-panel'),
  promociones: makeBaseValidator('promociones', ['name']),
  liquidaciones: makeBaseValidator('liquidaciones'),
  caja: makeBaseValidator('caja', ['amount']),
  gastos: makeBaseValidator('gastos', ['amount']),
  contabilidad: makeBaseValidator('contabilidad'),
  reportes: makeBaseValidator('reportes'),
  config: makeBaseValidator('config'),
  'config-enlaces': makeBaseValidator('config-enlaces'),
  captura: makeBaseValidator('captura'),
}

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
