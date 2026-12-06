import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { MODULE_VALIDATORS } from '../validations'

describe('moduleCoverage', () => {
  it('garantiza que todo módulo real en src/modules/ tenga su validador registrado en src/validations/', () => {
    const modulesDir = path.resolve(__dirname, '../modules')
    const moduleFolders = fs
      .readdirSync(modulesDir, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .sort()

    const registered = new Set(Object.keys(MODULE_VALIDATORS))
    const missing = moduleFolders.filter((name) => !registered.has(name))
    const extra = [...registered].filter((name) => !moduleFolders.includes(name))

    expect(missing).toEqual([])
    expect(extra).toEqual([])
    expect(moduleFolders.length).toBe(5)
  })
})
