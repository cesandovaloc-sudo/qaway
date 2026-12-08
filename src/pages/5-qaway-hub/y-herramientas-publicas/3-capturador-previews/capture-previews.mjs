/**
 * Capturador automático de vistas previas del Hub (0 tokens LLM — 100% local con Puppeteer + Sharp).
 * Oculta automáticamente banners de cookies, chats flotantes, modales y overlays antes de capturar.
 *
 * Uso:
 *   node src/pages/5-qaway-hub/y-herramientas-publicas/3-capturador-previews/capture-previews.mjs --all
 *   node src/pages/5-qaway-hub/y-herramientas-publicas/3-capturador-previews/capture-previews.mjs --route /academy/app/cursos --out preview-academy.webp --webp
 */
import puppeteer from 'puppeteer'
import sharp from 'sharp'
import { existsSync } from 'fs'
import { mkdir } from 'fs/promises'
import os from 'os'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const repoRoot = path.resolve(__dirname, '../../../../..')
const defaultOutDir = path.join(repoRoot, 'public', 'assets', 'hub-previews')

const BASE = process.env.PREVIEW_BASE_URL || 'http://localhost:4100'

const HUB_APPS = [
  { slug: 'agentes', path: '/hub/agentes', file: 'preview-agentes.png' },
  { slug: 'agenda', path: '/hub/agenda', file: 'preview-agenda.png' },
  { slug: 'pagos', path: '/hub/pagos', file: 'preview-pagos.png' },
  { slug: 'inventario', path: '/hub/inventario', file: 'preview-inventario.png' },
  { slug: 'academy', path: '/hub/academy', file: 'preview-academy.png' },
  { slug: 'creador-contenido', path: '/hub/creador-contenido', file: 'preview-creador.png' },
]

function parseArgs(argv) {
  const args = { all: false, auth: false, route: '', out: '', webp: false, width: 1440, height: 900 }
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i]
    const v = argv[i + 1]
    if (k === '--all') args.all = true
    else if (k === '--auth') args.auth = true
    else if (k === '--webp') args.webp = true
    else if (k === '--route' && v) { args.route = v; i++ }
    else if (k === '--out' && v) { args.out = v; i++ }
    else if (k === '--width' && v) { args.width = Number(v) || 1440; i++ }
    else if (k === '--height' && v) { args.height = Number(v) || 900; i++ }
  }
  return args
}

/**
 * Oculta banners de cookies, botones flotantes, chats y modales antes de capturar.
 */
async function hideFloatingNoise(page) {
  await page.evaluate(() => {
    const style = document.createElement('style')
    style.textContent = `
      [id*="cookie" i], [class*="cookie" i], [aria-label*="cookie" i],
      [id*="consent" i], [class*="consent" i],
      [class*="floating" i], [class*="whatsapp" i], [class*="copilot" i],
      [class*="chat-widget" i], [data-floating="true"] {
        display: none !important;
        visibility: hidden !important;
        opacity: 0 !important;
      }
      ::-webkit-scrollbar {
        display: none !important;
        width: 0 !important;
        height: 0 !important;
      }
      html, body, * {
        scrollbar-width: none !important;
      }
    `
    document.head.appendChild(style)

    // Ocultar elementos fixed en esquinas inferiores (chats, asistentes, cookies)
    const vw = window.innerWidth
    const vh = window.innerHeight
    document.querySelectorAll('body *').forEach((el) => {
      if (!(el instanceof HTMLElement)) return
      const cs = window.getComputedStyle(el)
      if (cs.position !== 'fixed') return
      const rect = el.getBoundingClientRect()
      const isBottomCorner = rect.bottom > vh - 160 && (rect.right > vw - 180 || rect.left < 180)
      const isCookieBanner = rect.height < 220 && rect.bottom >= vh - 20 && rect.width > vw * 0.4
      if (isBottomCorner || isCookieBanner) {
        el.style.setProperty('display', 'none', 'important')
      }
    })
  })
}

async function captureTarget(browser, targetUrl, destPath, { width, height, webp, auth }) {
  const page = await browser.newPage()
  await page.setViewport({ width, height })
  try {
    await page.goto(targetUrl, { waitUntil: 'networkidle2', timeout: 25000 })
    if (auth && page.url().includes('/login')) {
      console.log('→ Inicia sesión en la ventana abierta; capturando automáticamente al ingresar...')
      await page.waitForFunction(() => !window.location.pathname.includes('/login'), { timeout: 120000 })
      await page.waitForNetworkIdle({ idleTime: 600, timeout: 15000 }).catch(() => {})
    }
    await new Promise((r) => setTimeout(r, 1400))
    await hideFloatingNoise(page)
    await new Promise((r) => setTimeout(r, 200))

    if (webp || destPath.toLowerCase().endsWith('.webp')) {
      const pngBuffer = await page.screenshot({ fullPage: false })
      await sharp(pngBuffer).webp({ quality: 86 }).toFile(destPath)
    } else {
      await page.screenshot({ path: destPath, fullPage: false })
    }
    console.log(`✓ Capturado: ${destPath}`)
  } finally {
    await page.close()
  }
}

function resolveExecutablePath() {
  if (process.env.CHROME_PATH && existsSync(process.env.CHROME_PATH)) return process.env.CHROME_PATH
  const candidates = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  ]
  return candidates.find((p) => existsSync(p))
}

async function main() {
  const args = parseArgs(process.argv.slice(2))
  if (!args.all && !args.route) {
    console.log('Uso: --all | --route /ruta [--out archivo.png|webp] [--webp]')
    process.exit(0)
  }

  await mkdir(defaultOutDir, { recursive: true })
  const executablePath = resolveExecutablePath()
  const userDataDir = args.auth ? path.join(os.tmpdir(), 'qaway-preview-profile') : undefined
  const browser = await puppeteer.launch({
    headless: args.auth ? false : true,
    ...(userDataDir ? { userDataDir } : {}),
    ...(executablePath ? { executablePath } : {}),
    ...(args.auth ? { defaultViewport: null } : {}),
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
  })

  try {
    if (args.all) {
      for (const app of HUB_APPS) {
        const fileName = args.webp ? app.file.replace(/\.png$/i, '.webp') : app.file
        const dest = path.join(defaultOutDir, fileName)
        await captureTarget(browser, `${BASE}${app.path}`, dest, args)
      }
    } else {
      const safeName = args.out || `capture-${Date.now()}.${args.webp ? 'webp' : 'png'}`
      const dest = path.isAbsolute(safeName) ? safeName : path.join(defaultOutDir, safeName)
      await mkdir(path.dirname(dest), { recursive: true })
      await captureTarget(browser, `${BASE}${args.route}`, dest, args)
    }
  } finally {
    await browser.close()
  }
}

main().catch((err) => {
  console.error('Error en capturador:', err.message)
  process.exit(1)
})
