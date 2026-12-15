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

describe('Consistencia de Shell único (WorkspaceShell + ModuleHeader + Footer oficial) desde shared', () => {
  it('WorkspaceShell en shared provee footer oficial por defecto y workspace.css / panel-system.css completan el sistema', () => {
    const shellSrc = fs.readFileSync(path.join(SRC_DIR, 'shared', 'shell', 'WorkspaceShell.tsx'), 'utf8')
    const cssSrc = fs.readFileSync(path.join(SRC_DIR, 'shared', 'styles', 'workspace.css'), 'utf8')
    const panelCssSrc = fs.readFileSync(path.join(SRC_DIR, 'shared', 'styles', 'panel-system.css'), 'utf8')
    const layoutSrc = fs.readFileSync(path.join(SRC_DIR, 'app', 'layouts', 'AppLayout.tsx'), 'utf8')
    expect(shellSrc).toContain('const resolvedFooter = footer ?? null')
    expect(cssSrc).toContain('.inv-workspace > footer.footer')
    expect(panelCssSrc).toContain('.pxp-metric-top')
    expect(layoutSrc).not.toContain('className="inv-workspace')
  })

  it('Accesos Rápidos Prioritarios usa un h2 y el contrato visual compartido', () => {
    const componentSrc = fs.readFileSync(
      path.join(SRC_DIR, 'components', 'dashboard', 'QuickAccessCards.tsx'),
      'utf8',
    )
    const indexCssSrc = fs.readFileSync(path.join(SRC_DIR, 'index.css'), 'utf8')
    const workspaceCssSrc = fs.readFileSync(path.join(SRC_DIR, 'shared', 'styles', 'workspace.css'), 'utf8')

    expect(indexCssSrc).toContain('@import "./shared/styles/workspace.css"')
    expect(componentSrc).toMatch(/<h2 className="inv-quick-access__title">\s*Accesos Rápidos Prioritarios\s*<\/h2>/)
    expect(componentSrc).not.toMatch(/<h3[^>]*>\s*Accesos Rápidos Prioritarios/)
    expect(workspaceCssSrc).toContain('.qaway-inventario-root .inv-quick-access__title')
  })

  it('shell, header y sidebar no contienen clases naranja ni #ff4b0b', () => {
    const dirs = [
      path.join(SRC_DIR, 'shared', 'shell'),
      path.join(SRC_DIR, 'components', 'header'),
      path.join(SRC_DIR, 'components', 'sidebar'),
    ]
    const offenders: string[] = []
    for (const dir of dirs) {
      if (!fs.existsSync(dir)) continue
      for (const f of fs.readdirSync(dir)) {
        if (!/\.(tsx?|jsx?|css)$/.test(f)) continue
        const full = path.join(dir, f)
        const src = fs.readFileSync(full, 'utf8')
        if (/#ff4b0b|\b(?:bg|text|border)-orange-\d+/i.test(src)) {
          offenders.push(path.relative(SRC_DIR, full))
        }
      }
    }
    expect(offenders, 'Colores naranja residuales en shell/header/sidebar').toEqual([])
  })

  const moduleFolders = fs
    .readdirSync(MODULES_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort()

  for (const mod of moduleFolders) {
    const modDir = path.join(MODULES_DIR, mod)
    const viewFileName = fs.readdirSync(modDir).find((f) => f.endsWith('View.tsx'))

    it(`módulo "${mod}" usa exactamente 1 WorkspaceShell, 1 ModuleHeader, footer oficial y 0 legacy/mojibake`, () => {
      expect(viewFileName, `Falta *View.tsx en src/modules/${mod}`).toBeTruthy()
      const chain = collectModuleChain(path.join(modDir, viewFileName!))

      let workspaceShellCount = 0
      let moduleHeaderCount = 0
      let disablesFooter = false
      const legacyHeadings: string[] = []
      const inlineStyleBlocks: string[] = []
      const mojibakeFiles: string[] = []
      const stringifiedJsxProps: string[] = []

      for (const file of chain) {
        const src = fs.readFileSync(file, 'utf8')
        const rel = path.relative(SRC_DIR, file)
        if (/<WorkspaceShell\b/.test(src)) workspaceShellCount++
        if (/<ModuleHeader\b/.test(src)) moduleHeaderCount++
        if (/<WorkspaceShell\b[^>]*\bfooter=\{\s*null\s*\}/.test(src)) disablesFooter = true
        if (/className=["']pxp-heading["']/.test(src)) legacyHeadings.push(rel)
        if (/<style>\{(css|popupCss)\}<\/style>/.test(src)) inlineStyleBlocks.push(rel)
        if (/Ãƒ|Ã‚|Æ’/.test(src)) mojibakeFiles.push(rel)
        if (/(?:title|description)="[^"]*\{[^"]*"/.test(src)) stringifiedJsxProps.push(rel)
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
      expect(
        disablesFooter,
        `[${mod}] No puede desactivar el footer oficial con footer={null} (${chainRel})`,
      ).toBe(false)
      expect(legacyHeadings, `[${mod}] pxp-heading legacy encontrado`).toEqual([])
      expect(inlineStyleBlocks, `[${mod}] <style>{css}</style> encontrado`).toEqual([])
      expect(mojibakeFiles, `[${mod}] mojibake UTF-8 encontrado`).toEqual([])
      expect(stringifiedJsxProps, `[${mod}] expresión JSX literal dentro de string en title/description`).toEqual([])
    })
  }
})
