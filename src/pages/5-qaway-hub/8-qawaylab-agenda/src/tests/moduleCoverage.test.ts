import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { MODULE_VALIDATORS, VALIDATION_EXEMPT_MODULES } from '../validations'

describe('moduleCoverage', () => {
  it('garantiza que todo módulo real en src/modules/ tenga su validador registrado en src/validations/', () => {
    const modulesDir = path.resolve(__dirname, '../modules')
    if (!fs.existsSync(modulesDir)) {
      throw new Error(`No existe el directorio ${modulesDir}`)
    }
    const moduleFolders = fs
      .readdirSync(modulesDir, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .filter((name) => !VALIDATION_EXEMPT_MODULES.has(name))

    const registered = new Set(Object.keys(MODULE_VALIDATORS))
    const missing = moduleFolders.filter((name) => !registered.has(name))

    expect(missing).toEqual([])
  })
})
