/**
 * Motor local de captura y optimización del Capturador de Previews (Puppeteer + Sharp).
 *
 * 0 tokens LLM. Todo corre en la máquina del usuario y solo se carga desde el
 * middleware de desarrollo (`viteCapturadorPlugin.mjs`), nunca en `vite build`.
 *
 * Este archivo es el único hogar de la lógica de captura. Exporta funciones
 * puras para la API local y también mantiene el soporte CLI histórico:
 *
 *   node src/pages/5-qaway-hub/y-herramientas-publicas/3.1-app_capturador/server/capturadorEngine.mjs --all
 *   node ... --route /academy/app/panel --out preview-academy.webp --webp
 *   node ... --route /academy/app/panel --out preview-academy.webp --webp --pause
 */
import puppeteer from 'puppeteer'
import sharp from 'sharp'
import { existsSync } from 'fs'
import { mkdir, readdir, rm, stat, writeFile } from 'fs/promises'
import os from 'os'
import path from 'path'
import readline from 'readline'
import { fileURLToPath, pathToFileURL } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

/** Raíz del repo: server → 3.1-app_capturador → y-herramientas-publicas → 5-qaway-hub → pages → src → raíz. */
const REPO_ROOT = path.resolve(__dirname, '../../../../../..')

/** Perfil persistente de sesión (regla obligatoria: nunca en os.tmpdir()). */
export const PROFILE_DIR = path.join(os.homedir(), '.qaway-preview-profile')

export const PREVIEWS_DIR = path.join(REPO_ROOT, 'public', 'assets', 'hub-previews')
const ALT_PREVIEWS_DIR = path.join(REPO_ROOT, 'public', 'assets', 'previews')
const DOWNLOADS_DIR = path.join(os.homedir(), 'Downloads')

const DEFAULT_BASE_URL = process.env.PREVIEW_BASE_URL || 'http://localhost:4100'
const MAX_FULLPAGE_HEIGHT = 18000

/** Destinos permitidos. Nada fuera de esta lista puede escribirse desde la API. */
const DESTINATIONS = {
  'public/assets/hub-previews/': () => PREVIEWS_DIR,
  'public/assets/previews/': () => ALT_PREVIEWS_DIR,
  Descargas: () => DOWNLOADS_DIR,
}

const HUB_APPS = [
  { slug: 'agentes', path: '/hub/agentes', file: 'preview-agentes.webp' },
  { slug: 'agenda', path: '/hub/agenda', file: 'preview-agenda.webp' },
  { slug: 'crm', path: '/hub/crm', file: 'preview-crm.webp' },
  { slug: 'inventario', path: '/hub/inventario', file: 'preview-inventario.webp' },
  { slug: 'gestor-proyectos', path: '/hub/gestor_proyectos', file: 'preview-gestor-proyectos.webp' },
  { slug: 'blog-editor', path: '/hub/blog-editor', file: 'preview-blog-editor.webp' },
  { slug: 'creative-studio', path: '/hub/creative-studio', file: 'preview-creative-studio.webp' },
  { slug: 'rag', path: '/hub/rag', file: 'preview-rag.webp' },
  { slug: 'clinica', path: '/hub/clinica', file: 'preview-clinica.webp' },
  { slug: 'academy', path: '/academy/app/panel', file: 'preview-academy.webp' },
]

const CHROME_CANDIDATES = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
]

const BROWSER_ARGS = ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage']

/** @type {import('puppeteer').Browser | null} */
let headlessBrowser = null
/** @type {import('puppeteer').Browser | null} */
let loginBrowser = null

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

// En Windows la caché de archivos de libvips deja los .webp abiertos y bloquea
// sobrescribir/eliminar desde el explorador. Desactivada: el historial se relee
// al instante y el motor no retiene handles de archivos ya procesados.
sharp.cache({ files: 0 })

function resolveExecutablePath() {
  if (process.env.CHROME_PATH && existsSync(process.env.CHROME_PATH)) return process.env.CHROME_PATH
  return CHROME_CANDIDATES.find((candidate) => existsSync(candidate))
}

function toInt(value, fallback, min, max) {
  const n = Number(value)
  if (!Number.isFinite(n)) return fallback
  return Math.min(max, Math.max(min, Math.round(n)))
}

/** Resuelve rutas relativas contra la web local; acepta URL absoluta. */
export function resolveTargetUrl(input, baseUrl = DEFAULT_BASE_URL) {
  const raw = String(input || '').trim()
  if (!raw) throw new Error('Falta la URL o ruta a capturar.')
  if (/^https?:\/\//i.test(raw)) return raw
  if (raw.startsWith('/')) return `${baseUrl}${raw}`
  return `${baseUrl}/${raw}`
}

export function normalizeCaptureOptions(options = {}) {
  return {
    url: options.url,
    baseUrl: options.baseUrl || DEFAULT_BASE_URL,
    width: toInt(options.width, 1440, 100, 4096),
    height: toInt(options.height, 900, 100, 12000),
    fullPage: Boolean(options.fullPage),
    hideCookies: options.hideCookies !== false,
    hideChats: options.hideChats !== false,
    hideScroll: options.hideScroll !== false,
    autoScroll: options.autoScroll !== false,
    format: options.format === 'png' ? 'png' : 'webp',
    quality: toInt(options.quality, 86, 10, 100),
    filename: typeof options.filename === 'string' ? options.filename : '',
    saveToDisk: Boolean(options.saveToDisk),
    destination: options.destination || 'public/assets/hub-previews/',
  }
}

// ---------------------------------------------------------------------------
// Sesión (perfil persistente)
// ---------------------------------------------------------------------------

function isLoginBrowserOpen() {
  return Boolean(loginBrowser && loginBrowser.connected)
}

export async function getSessionStatus() {
  const hasProfile = existsSync(PROFILE_DIR)
  let hasCookies = false
  let updatedAt = null
  if (hasProfile) {
    hasCookies = [
      path.join(PROFILE_DIR, 'Default', 'Network', 'Cookies'),
      path.join(PROFILE_DIR, 'Default', 'Cookies'),
      path.join(PROFILE_DIR, 'Network', 'Cookies'),
    ].some((file) => existsSync(file))
    try {
      updatedAt = (await stat(PROFILE_DIR)).mtime.toISOString()
    } catch {
      updatedAt = null
    }
  }
  return {
    ok: true,
    active: hasProfile && hasCookies,
    hasProfile,
    hasCookies,
    loginOpen: isLoginBrowserOpen(),
    profilePath: PROFILE_DIR,
    updatedAt,
  }
}

async function closeHeadlessBrowser() {
  if (!headlessBrowser) return
  const browser = headlessBrowser
  headlessBrowser = null
  await browser.close().catch(() => {})
}

async function closeLoginBrowser() {
  if (!loginBrowser) return
  const browser = loginBrowser
  loginBrowser = null
  await browser.close().catch(() => {})
}

/**
 * Abre Chrome visible con el perfil persistente para iniciar/renovar login.
 * Devuelve de inmediato: la ventana queda abierta hasta que el usuario la cierre.
 */
export async function launchLoginSession(options = {}) {
  if (isLoginBrowserOpen()) {
    return { ok: true, opened: false, alreadyOpen: true, loginOpen: true, profilePath: PROFILE_DIR }
  }
  // Un solo Chrome puede usar el perfil: cerramos el headless compartido.
  await closeHeadlessBrowser()
  const executablePath = resolveExecutablePath()
  loginBrowser = await puppeteer.launch({
    headless: false,
    userDataDir: PROFILE_DIR,
    defaultViewport: null,
    ...(executablePath ? { executablePath } : {}),
    args: [...BROWSER_ARGS, '--start-maximized'],
  })
  loginBrowser.on('disconnected', () => {
    loginBrowser = null
  })
  const target = resolveTargetUrl(options.url || options.targetUrl || '/hub', options.baseUrl)
  const pages = await loginBrowser.pages()
  const page = pages[0] || (await loginBrowser.newPage())
  await page.goto(target, { waitUntil: 'domcontentloaded', timeout: 30000 }).catch(() => {})
  return { ok: true, opened: true, alreadyOpen: false, loginOpen: true, url: target, profilePath: PROFILE_DIR }
}

export async function clearSession() {
  await closeLoginBrowser()
  await closeHeadlessBrowser()
  const existed = existsSync(PROFILE_DIR)
  if (existed) {
    await rm(PROFILE_DIR, { recursive: true, force: true, maxRetries: 6, retryDelay: 250 })
  }
  return { ok: true, removed: existed, profilePath: PROFILE_DIR }
}

// ---------------------------------------------------------------------------
// Navegador compartido
// ---------------------------------------------------------------------------

async function launchBrowser({ headless }) {
  const executablePath = resolveExecutablePath()
  const browser = await puppeteer.launch({
    headless,
    userDataDir: PROFILE_DIR,
    ...(executablePath ? { executablePath } : {}),
    ...(headless ? {} : { defaultViewport: null }),
    args: BROWSER_ARGS,
  })
  return browser
}

async function getHeadlessBrowser() {
  if (headlessBrowser && headlessBrowser.connected) return headlessBrowser
  headlessBrowser = await launchBrowser({ headless: true })
  headlessBrowser.on('disconnected', () => {
    headlessBrowser = null
  })
  return headlessBrowser
}

/**
 * Si hay una ventana de login abierta reutilizamos ese Chrome (evita el lock
 * del perfil). En caso contrario usamos el navegador headless compartido.
 */
async function getCaptureBrowser() {
  if (isLoginBrowserOpen()) return loginBrowser
  return getHeadlessBrowser()
}

/** Cierra navegadores al apagar el dev server. */
export async function shutdownEngine() {
  await closeLoginBrowser()
  await closeHeadlessBrowser()
}

// ---------------------------------------------------------------------------
// Limpieza visual de la página
// ---------------------------------------------------------------------------

/**
 * Oculta ruido flotante (cookies, chats, scrollbars) antes de capturar.
 *
 * Protección obligatoria: nunca toca `<aside>`, `<nav>`, sus descendientes ni
 * contenedores altos (`rect.height > vh * 0.5`). Así un sidebar de app queda
 * visible aunque use clases parecidas a widgets.
 */
async function hideFloatingNoise(page, { hideCookies, hideChats, hideScroll }) {
  await page.evaluate(
    (options) => {
      const vw = window.innerWidth
      const vh = window.innerHeight

      const isProtected = (el) => {
        if (!(el instanceof HTMLElement)) return true
        if (el.tagName === 'ASIDE' || el.tagName === 'NAV') return true
        if (el.closest('aside, nav')) return true
        const rect = el.getBoundingClientRect()
        if (rect.height > vh * 0.5) return true
        return false
      }

      if (options.hideScroll) {
        const style = document.createElement('style')
        style.textContent =
          '::-webkit-scrollbar{display:none !important;width:0 !important;height:0 !important}' +
          'html,body,*{scrollbar-width:none !important}'
        document.head.appendChild(style)
      }

      const hide = (el) => {
        el.style.setProperty('display', 'none', 'important')
      }

      document.querySelectorAll('body *').forEach((el) => {
        if (!(el instanceof HTMLElement)) return
        if (isProtected(el)) return
        const rect = el.getBoundingClientRect()
        if (rect.width === 0 || rect.height === 0) return

        const className = typeof el.className === 'string' ? el.className : ''
        const signature = `${el.id} ${className}`.toLowerCase()
        const style = window.getComputedStyle(el)
        const isFixed = style.position === 'fixed'

        const cookieMatch = options.hideCookies && /cookie|consent/.test(signature)
        const chatMatch =
          options.hideChats && /floating|whatsapp|copilot|chat-widget|livechat|intercom|crisp/.test(signature)

        const smallBottomCorner =
          isFixed &&
          rect.height < 260 &&
          rect.width < 420 &&
          rect.bottom > vh - 160 &&
          (rect.right > vw - 180 || rect.left < 180)
        const cookieBanner =
          options.hideCookies && isFixed && rect.height < 220 && rect.bottom >= vh - 20 && rect.width > vw * 0.4
        const classNoise =
          (cookieMatch || chatMatch) && rect.height < vh * 0.5 && rect.width < vw * 0.85

        if (smallBottomCorner || cookieBanner || classNoise) hide(el)
      })
    },
    { hideCookies, hideChats, hideScroll },
  )
}

async function autoScrollPage(page) {
  await page.evaluate(async () => {
    const step = 600
    const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

    const docTotal = Math.max(document.documentElement?.scrollHeight || 0, document.body?.scrollHeight || 0)
    for (let y = 0; y <= docTotal; y += step) {
      window.scrollTo(0, y)
      await delay(120)
    }

    const candidates = Array.from(document.querySelectorAll('#root, #root *, main, main *')).filter((el) => {
      if (!(el instanceof HTMLElement)) return false
      if (el.scrollHeight <= el.clientHeight + 20) return false
      const style = window.getComputedStyle(el)
      return ['auto', 'scroll', 'overlay'].includes(style.overflowY)
    })

    candidates.sort((a, b) => b.scrollHeight - b.clientHeight - (a.scrollHeight - a.clientHeight))
    for (const container of candidates.slice(0, 3)) {
      const total = container.scrollHeight
      for (let y = 0; y <= total; y += step) {
        container.scrollTop = y
        await delay(120)
      }
      container.scrollTop = 0
    }

    window.scrollTo(0, 0)
  })
}

async function prepareFullPageViewport(page, { width, height }) {
  const realHeight = await page.evaluate(
    async ({ baseHeight, maxHeight }) => {
      const getDocHeight = () =>
        Math.max(document.documentElement?.scrollHeight || 0, document.body?.scrollHeight || 0)

      const getInternalMaxHeight = () => {
        let max = 0
        document.querySelectorAll('#root, #root *, main, main *').forEach((el) => {
          if (!(el instanceof HTMLElement)) return
          const style = window.getComputedStyle(el)
          if (style.position === 'fixed') return
          if (el.scrollHeight > max) max = el.scrollHeight
        })
        return max
      }

      const initialDocHeight = getDocHeight()
      const initialInternalHeight = getInternalMaxHeight()
      const initialMax = Math.max(initialDocHeight, initialInternalHeight)

      const roots = [document.documentElement, document.body, document.getElementById('root')].filter(Boolean)
      const wrappers = Array.from(document.querySelectorAll('#root *, main, main *')).filter((el) => {
        if (!(el instanceof HTMLElement)) return false
        const style = window.getComputedStyle(el)
        if (style.position === 'fixed') return false
        const cls = typeof el.className === 'string' ? el.className : ''
        const hasConstraintClass =
          /\b(h-screen|max-h-screen|overflow-hidden|overflow-y-auto|overflow-y-scroll|overflow-x-hidden)\b/.test(cls)
        const hasScrollOverflow = style.overflowY === 'auto' || style.overflowY === 'scroll'
        const hasHiddenOverflow = style.overflowY === 'hidden' && el.scrollHeight > el.clientHeight + 20
        return hasConstraintClass || hasScrollOverflow || hasHiddenOverflow || el.scrollHeight > el.clientHeight + 20
      })

      const isRestricted =
        initialDocHeight <= baseHeight + 40 &&
        (initialInternalHeight > initialDocHeight + 20 || wrappers.length > 0)

      if (isRestricted || initialInternalHeight > initialDocHeight + 20) {
        for (const el of [...roots, ...wrappers]) {
          if (el instanceof HTMLElement) {
            el.setAttribute('data-cap-fullpage-expand', '1')
          }
        }

        const prevStyle = document.getElementById('__cap_fullpage_expand')
        if (prevStyle) prevStyle.remove()

        const styleEl = document.createElement('style')
        styleEl.id = '__cap_fullpage_expand'
        styleEl.textContent =
          'html, body, #root, [data-cap-fullpage-expand="1"] {' +
          '  height: auto !important;' +
          '  max-height: none !important;' +
          '  overflow: visible !important;' +
          '}'
        document.head.appendChild(styleEl)

        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
      }

      const finalHeight = Math.max(getDocHeight(), getInternalMaxHeight(), initialMax)
      return Math.min(maxHeight, Math.max(baseHeight, Math.ceil(finalHeight)))
    },
    { baseHeight: height, maxHeight: MAX_FULLPAGE_HEIGHT },
  )

  if (realHeight > height) {
    await page.setViewport({ width, height: realHeight, deviceScaleFactor: 1 })
    await sleep(150)
  }
}

// ---------------------------------------------------------------------------
// Captura
// ---------------------------------------------------------------------------

/**
 * Captura una página con el navegador indicado y devuelve el buffer ya
 * codificado (WebP o PNG) junto con sus metadatos reales.
 */
async function captureWithBrowser(browser, rawOptions) {
  const options = normalizeCaptureOptions(rawOptions)
  const targetUrl = resolveTargetUrl(options.url, options.baseUrl)
  const startedAt = Date.now()
  const page = await browser.newPage()
  try {
    await page.setViewport({ width: options.width, height: options.height, deviceScaleFactor: 1 })
    await page.goto(targetUrl, { waitUntil: 'networkidle2', timeout: 35000 })
    const finalUrl = page.url()
    const pathname = (() => {
      try {
        return new URL(finalUrl).pathname
      } catch {
        return finalUrl
      }
    })()
    const redirectedToLogin = /\/login(\/|\?|$)/i.test(pathname)

    await sleep(1200)
    if (options.fullPage && options.autoScroll) {
      await autoScrollPage(page)
      await sleep(500)
    }
    await hideFloatingNoise(page, options)
    await sleep(200)
    if (options.fullPage) {
      await prepareFullPageViewport(page, options)
    }

    const pngBuffer = await page.screenshot({ fullPage: options.fullPage })
    const buffer =
      options.format === 'webp' ? await sharp(pngBuffer).webp({ quality: options.quality }).toBuffer() : pngBuffer
    const meta = await sharp(buffer).metadata()
    return {
      buffer,
      format: options.format,
      width: meta.width || options.width,
      height: meta.height || options.height,
      sourceSizeBytes: pngBuffer.length,
      redirectedToLogin,
      finalUrl,
      durationMs: Date.now() - startedAt,
    }
  } finally {
    await page.close().catch(() => {})
  }
}

function resolveDestinationDir(destination) {
  const key = String(destination || '').trim()
  const resolver = DESTINATIONS[key] || DESTINATIONS['public/assets/hub-previews/']
  return resolver()
}

function sanitizeFilename(filename, fallbackExt = 'webp') {
  const raw = path.basename(String(filename || '').trim())
  const cleaned = raw
    .replace(/[\\/:*?"<>|]+/g, '-')
    .replace(/\.{2,}/g, '.')
    .replace(/^[.\s]+/, '')
    .trim()
    .slice(0, 120)
  if (!cleaned) return `capture-${Date.now()}.${fallbackExt}`
  if (/\.(webp|png|jpe?g)$/i.test(cleaned)) return cleaned
  return `${cleaned}.${fallbackExt}`
}

function dataUrlToBuffer(dataUrl) {
  const match = /^data:(image\/[a-z0-9.+-]+);base64,(.+)$/i.exec(String(dataUrl || ''))
  if (!match) throw new Error('dataUrl inválido: se esperaba una imagen base64.')
  return { buffer: Buffer.from(match[2], 'base64'), mime: match[1].toLowerCase() }
}

/** Guarda una captura en un destino permitido. */
export async function savePreviewAsset({ buffer, dataUrl, filename, destination } = {}) {
  const dir = resolveDestinationDir(destination)
  let data = buffer
  let ext = 'webp'
  if (!data) {
    if (!dataUrl) throw new Error('No hay imagen para guardar.')
    const decoded = dataUrlToBuffer(dataUrl)
    data = decoded.buffer
    if (decoded.mime.includes('png')) ext = 'png'
    else if (decoded.mime.includes('jpeg')) ext = 'jpg'
  }
  const safeName = sanitizeFilename(filename, ext)
  await mkdir(dir, { recursive: true })
  const filePath = path.join(dir, safeName)
  if (!filePath.startsWith(dir + path.sep)) throw new Error('Ruta de destino no permitida.')
  await writeFile(filePath, data)
  return { ok: true, filePath, filename: safeName, sizeBytes: data.length, destination: dir }
}

/** Lista las capturas reales del Hub con sus dimensiones y peso. */
export async function listHistory({ limit = 24 } = {}) {
  if (!existsSync(PREVIEWS_DIR)) return { ok: true, items: [] }
  const files = (await readdir(PREVIEWS_DIR)).filter((name) => /\.(webp|png|jpe?g)$/i.test(name))
  const items = []
  for (const name of files) {
    const filePath = path.join(PREVIEWS_DIR, name)
    try {
      const info = await stat(filePath)
      let width = null
      let height = null
      try {
        const meta = await sharp(filePath).metadata()
        width = meta.width || null
        height = meta.height || null
      } catch {
        // Un archivo corrupto no debe tumbar el listado.
      }
      items.push({
        name,
        url: `/assets/hub-previews/${encodeURIComponent(name)}`,
        sizeBytes: info.size,
        sizeKB: Math.round(info.size / 1024),
        width,
        height,
        modifiedAt: info.mtime.toISOString(),
      })
    } catch {
      // Ignorar archivos que desaparecieron mientras se listaban.
    }
  }
  items.sort((a, b) => new Date(b.modifiedAt).getTime() - new Date(a.modifiedAt).getTime())
  return { ok: true, items: items.slice(0, Math.max(1, limit)), directory: PREVIEWS_DIR }
}

/**
 * Punto de entrada de la API local: captura, codifica y opcionalmente guarda.
 */
export async function capturePreview(rawOptions = {}) {
  const options = normalizeCaptureOptions(rawOptions)
  const browser = await getCaptureBrowser()
  const shot = await captureWithBrowser(browser, options)
  const dataUrl = `data:image/${shot.format};base64,${shot.buffer.toString('base64')}`

  let filePath = null
  let savedFilename = null
  if (options.saveToDisk) {
    const saved = await savePreviewAsset({
      buffer: shot.buffer,
      filename: options.filename,
      destination: options.destination,
    })
    filePath = saved.filePath
    savedFilename = saved.filename
  }

  return {
    ok: true,
    dataUrl,
    filePath,
    filename: savedFilename,
    sizeBytes: shot.buffer.length,
    sourceSizeBytes: shot.sourceSizeBytes,
    width: shot.width,
    height: shot.height,
    format: shot.format,
    redirectedToLogin: shot.redirectedToLogin,
    finalUrl: shot.finalUrl,
    durationMs: shot.durationMs,
  }
}

// ---------------------------------------------------------------------------
// CLI (compatibilidad con el flujo histórico de captura)
// ---------------------------------------------------------------------------

function parseCliArgs(argv) {
  const args = {
    all: false,
    auth: false,
    pause: false,
    full: false,
    webp: false,
    route: '',
    out: '',
    width: 1440,
    height: 900,
  }
  for (let i = 0; i < argv.length; i++) {
    const key = argv[i]
    const value = argv[i + 1]
    if (key === '--all') args.all = true
    else if (key === '--auth') args.auth = true
    else if (key === '--pause') args.pause = true
    else if (key === '--full') args.full = true
    else if (key === '--webp') args.webp = true
    else if (key === '--route' && value) {
      args.route = value
      i++
    } else if (key === '--out' && value) {
      args.out = value
      i++
    } else if (key === '--width' && value) {
      args.width = Number(value) || 1440
      i++
    } else if (key === '--height' && value) {
      args.height = Number(value) || 900
      i++
    }
  }
  return args
}

function waitForEnter(promptText) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout })
    rl.question(promptText, () => {
      rl.close()
      resolve()
    })
  })
}

async function runCli(argv) {
  const args = parseCliArgs(argv)
  if (!args.all && !args.route) {
    console.log('Uso: --all | --route /ruta [--out archivo.png|webp] [--webp] [--pause] [--full]')
    return
  }

  await mkdir(PREVIEWS_DIR, { recursive: true })
  const showBrowser = args.auth || args.pause
  const browser = await launchBrowser({ headless: !showBrowser })
  const targets = args.all
    ? HUB_APPS.map((app) => ({ url: app.path, out: app.file }))
    : [
        {
          url: args.route,
          out: args.out || `capture-${Date.now()}.${args.webp ? 'webp' : 'png'}`,
        },
      ]

  try {
    for (const target of targets) {
      const dest = path.isAbsolute(target.out) ? target.out : path.join(PREVIEWS_DIR, target.out)
      await mkdir(path.dirname(dest), { recursive: true })
      const page = await browser.newPage()
      try {
        await page.setViewport({ width: args.width, height: args.height })
        await page.goto(resolveTargetUrl(target.url), { waitUntil: 'networkidle2', timeout: 25000 })
        if (args.pause) {
          await waitForEnter('→ Inicia sesión (marca "Recordarme"), ubícate en la vista y presiona ENTER... ')
          await page.waitForNetworkIdle({ idleTime: 500, timeout: 10000 }).catch(() => {})
          await page.setViewport({ width: args.width, height: args.height })
        } else if (args.auth && page.url().includes('/login')) {
          console.log('→ Inicia sesión en la ventana abierta; se capturará al ingresar...')
          await page.waitForFunction(() => !window.location.pathname.includes('/login'), { timeout: 120000 })
          await page.waitForNetworkIdle({ idleTime: 600, timeout: 15000 }).catch(() => {})
        }
        await sleep(1400)
        if (args.full) {
          await autoScrollPage(page)
          await sleep(500)
        }
        await hideFloatingNoise(page, { hideCookies: true, hideChats: true, hideScroll: true })
        await sleep(200)
        if (args.full) {
          await prepareFullPageViewport(page, { width: args.width, height: args.height })
        }
        const png = await page.screenshot({ fullPage: args.full })
        if (args.webp || dest.toLowerCase().endsWith('.webp')) {
          await sharp(png).webp({ quality: 86 }).toFile(dest)
        } else {
          await writeFile(dest, png)
        }
        console.log(`✓ Capturado: ${dest}`)
      } finally {
        await page.close().catch(() => {})
      }
    }
  } finally {
    await browser.close().catch(() => {})
  }
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === pathToFileURL(__filename).href) {
  runCli(process.argv.slice(2)).catch((error) => {
    console.error('Error en capturador:', error?.message || error)
    process.exitCode = 1
  })
}
