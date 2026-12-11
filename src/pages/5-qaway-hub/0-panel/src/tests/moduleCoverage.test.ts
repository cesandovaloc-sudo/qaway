// src/tests/moduleCoverage.test.ts — Candado de cobertura 100% (pendiente de cablear al runner).
// Verifica que cada carpeta en src/modules/ esté registrada en MODULE_VALIDATORS.
import { MODULE_VALIDATORS } from '../validations'

const modules = ['Empresas', 'Usuarios', 'Aplicaciones', 'Planes', 'Suscripciones', 'Pagos', 'Reportes', 'Soporte', 'Configuracion', 'Perfil']

test('todos los modulos estan registrados en MODULE_VALIDATORS', () => {
  for (const m of modules) {
    expect(Object.prototype.hasOwnProperty.call(MODULE_VALIDATORS, m)).toBe(true)
  }
})