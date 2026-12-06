import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { MODULE_VALIDATORS, VALIDATION_EXEMPT_MODULES } from '@/validations'

const MODULES_DIR = path.resolve(__dirname, '../modules')

describe('Cobertura 100% de módulos de QawayLab Inventario', () => {
  const moduleFolders = fs
    .readdirSync(MODULES_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort()

  it('detecta módulos registrados en src/modules/', () => {
    expect(moduleFolders.length).toBeGreaterThan(0)
  })

  it.each(moduleFolders)('el módulo "%s" tiene <Modulo>View.tsx, carpeta views/ y validador en MODULE_VALIDATORS', (folder) => {
    const folderPath = path.join(MODULES_DIR, folder)
    const files = fs.readdirSync(folderPath)
    const hasViewFile = files.some((f) => f.endsWith('View.tsx'))
    const hasViewsDir = fs.existsSync(path.join(folderPath, 'views'))

    expect(hasViewFile).toBe(true)
    expect(hasViewsDir).toBe(true)

    if (!VALIDATION_EXEMPT_MODULES.includes(folder)) {
      expect(MODULE_VALIDATORS[folder]).toBeTypeOf('function')
    }
  })
})
