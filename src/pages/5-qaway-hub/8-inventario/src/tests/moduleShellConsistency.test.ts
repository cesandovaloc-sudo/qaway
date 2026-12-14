import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const SRC_DIR = path.resolve(__dirname, '..')
const MODULES_DIR = path.join(SRC_DIR, 'modules')

function resolveImportToFile(fromFile: string, spec: string): string | null {
  let base: string
  if (spec.startsWith('@/')) {
    base = path.join(SRC_DIR, spec.slice(2))
  } else if (spec.startsWith('.')) {
    base = path.resolve(path.dirname(fromFile), spec)
  } else {
    return null
  }
  const candidates = [
    base,
    `${base}.tsx`,
    `${base}.ts`,
    `${base}.jsx`,
    `${base}.js`,
    path.join(base, 'index.tsx'),
    path.join(base, 'index.ts'),
  ]
  for (const c of candidates) {
    if (fs.existsSync(c) && fs.statSync(c).isFile()) return c
  }
  return null
}

/** Recorre la cadena View -> MainView -> Page -> Panel (máx 4 niveles) */
function collectModuleChain(viewFile: string): string[] {
  const visited = new Set<string>()
  const queue: Array<{ file: string; depth: number }> = [{ file: viewFile, depth: 0 }]

  while (queue.length > 0) {
    const current = queue.shift()!
    if (visited.has(current.file) || current.depth > 3) continue
    visited.add(current.file)

    const src = fs.readFileSync(current.file, 'utf8')
    const re = /(?:import\s+[\s\S]*?\s+from\s+|export\s+\{\s*default\s*\}\s+from\s+)['"]([^'"]+)['"]/g
    let match: RegExpExecArray | null
    while ((match = re.exec(src)) !== null) {
      const spec = match[1]
      if (!spec) continue
      // Solo seguir imports de vistas/páginas del módulo, no hooks/services/shared
      if (
        spec.includes('/views/') ||
        spec.startsWith('@/pages/') ||
        spec.includes('Panel') ||
        spec.includes('Module')
      ) {
        const resolved = resolveImportToFile(current.file, spec)
        if (resolved && !resolved.includes(`${path.sep}shared${path.sep}`)) {
          queue.push({ file: resolved, depth: current.depth + 1 })
        }
      }
    }
  }
  return [...visited]
}

describe('Consistencia de Shell único (WorkspaceShell + ModuleHeader) en todos los módulos', () => {
  const moduleFolders = fs
    .readdirSync(MODULES_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort()

  for (const mod of moduleFolders) {
    const modDir = path.join(MODULES_DIR, mod)
    const viewFileName = fs.readdirSync(modDir).find((f) => f.endsWith('View.tsx'))

    it(`módulo "${mod}" usa exactamente 1 WorkspaceShell, 1 ModuleHeader y 0 css/pxp-heading legacy`, () => {
      expect(viewFileName, `Falta *View.tsx en src/modules/${mod}`).toBeTruthy()
      const chain = collectModuleChain(path.join(modDir, viewFileName!))

      let workspaceShellCount = 0
      let moduleHeaderCount = 0
      const legacyHeadings: string[] = []
      const inlineStyleBlocks: string[] = []

      for (const file of chain) {
        const src = fs.readFileSync(file, 'utf8')
        const rel = path.relative(SRC_DIR, file)
        if (/<WorkspaceShell\b/.test(src)) workspaceShellCount++
        if (/<ModuleHeader\b/.test(src)) moduleHeaderCount++
        if (/className=["']pxp-heading["']/.test(src)) legacyHeadings.push(rel)
        if (/<style>\{(css|popupCss)\}<\/style>/.test(src)) inlineStyleBlocks.push(rel)
      }

      const chainRel = chain.map((f) => path.relative(SRC_DIR, f)).join(' -> ')
      expect(
        workspaceShellCount,
        `[${mod}] WorkspaceShell esperado=1, encontrado=${workspaceShellCount} (${chainRel})`,
      ).toBe(1)
      expect(
        moduleHeaderCount,
        `[${mod}] ModuleHeader esperado=1, encontrado=${moduleHeaderCount} (${chainRel})`,
      ).toBe(1)
      expect(legacyHeadings, `[${mod}] pxp-heading legacy encontrado`).toEqual([])
      expect(inlineStyleBlocks, `[${mod}] <style>{css}</style> encontrado`).toEqual([])
    })
  }
})
