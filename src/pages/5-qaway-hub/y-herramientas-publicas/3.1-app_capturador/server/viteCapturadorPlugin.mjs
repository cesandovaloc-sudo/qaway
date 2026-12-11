/**
 * Plugin Vite SOLO de desarrollo para el Capturador de Previews.
 *
 * Monta `/__local/capturador/*` en `configureServer`, por lo que no existe en
 * `vite build` ni se empaqueta en `dist/`. El motor (Puppeteer + Sharp) se
 * importa de forma dinámica en tiempo de ejecución: el proceso de build nunca
 * carga esas dependencias.
 */
import path from 'path'
import { pathToFileURL } from 'url'

const ENGINE_RELATIVE_PATH = path.join(
  'src',
  'pages',
  '5-qaway-hub',
  'y-herramientas-publicas',
  '3.1-app_capturador',
  'server',
  'capturadorEngine.mjs',
)

const MAX_BODY_BYTES = 40 * 1024 * 1024 // 40 MB: dataUrl de capturas full-page.

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload)
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  res.end(body)
}

function readJsonBody(req, limit = MAX_BODY_BYTES) {
  return new Promise((resolve, reject) => {
    let size = 0
    const chunks = []
    req.on('data', (chunk) => {
      size += chunk.length
      if (size > limit) {
        reject(new Error('Cuerpo de la petición demasiado grande.'))
        req.destroy()
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => {
      if (chunks.length === 0) return resolve({})
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')))
      } catch {
        reject(new Error('JSON inválido en el cuerpo de la petición.'))
      }
    })
    req.on('error', reject)
  })
}

/**
 * @returns {import('vite').Plugin}
 */
export function qawayCapturadorDevPlugin() {
  /** @type {string | null} */
  let projectRoot = null
  /** @type {Promise<typeof import('./capturadorEngine.mjs')> | null} */
  let enginePromise = null

  const loadEngine = () => {
    if (!projectRoot) throw new Error('El plugin del Capturador no conoce la raíz del proyecto.')
    if (!enginePromise) {
      const enginePath = path.join(projectRoot, ENGINE_RELATIVE_PATH)
      // Ruta absoluta en runtime: evita que el bundler de configuración de Vite
      // inlinee el motor y rompa el cálculo de `import.meta.url`.
      enginePromise = import(pathToFileURL(enginePath).href)
    }
    return enginePromise
  }

  return {
    name: 'qaway-capturador-dev',
    apply: 'serve',
    configResolved(config) {
      projectRoot = config.root
    },
    configureServer(server) {
      const handleEngineShutdown = () => {
        enginePromise
          ?.then((engine) => engine.shutdownEngine?.())
          .catch(() => {})
      }
      server.httpServer?.once('close', handleEngineShutdown)

      server.middlewares.use('/__local/capturador', async (req, res) => {
        const method = (req.method || 'GET').toUpperCase()
        const pathname = (() => {
          try {
            return new URL(req.url || '/', 'http://localhost').pathname.replace(/\/+$/, '') || '/'
          } catch {
            return '/'
          }
        })()

        // Prefijo de API: fuera de los endpoints conocidos devolvemos 404 JSON
        // (nunca el fallback HTML de la SPA).
        const known = new Set(['/', '/session', '/session/login', '/capture', '/save', '/history'])
        if (!known.has(pathname)) {
          return sendJson(res, 404, { ok: false, error: 'Endpoint no encontrado.' })
        }

        try {
          const engine = await loadEngine()

          if (method === 'GET' && pathname === '/session') {
            return sendJson(res, 200, await engine.getSessionStatus())
          }
          if (method === 'POST' && pathname === '/session/login') {
            const body = await readJsonBody(req, 64 * 1024)
            return sendJson(res, 200, await engine.launchLoginSession(body))
          }
          if (method === 'DELETE' && pathname === '/session') {
            return sendJson(res, 200, await engine.clearSession())
          }
          if (method === 'POST' && pathname === '/capture') {
            const body = await readJsonBody(req, 512 * 1024)
            return sendJson(res, 200, await engine.capturePreview(body))
          }
          if (method === 'POST' && pathname === '/save') {
            const body = await readJsonBody(req)
            return sendJson(res, 200, await engine.savePreviewAsset(body))
          }
          if (method === 'GET' && pathname === '/history') {
            return sendJson(res, 200, await engine.listHistory())
          }

          return sendJson(res, 405, { ok: false, error: `Método ${method} no permitido en ${pathname}.` })
        } catch (error) {
          return sendJson(res, 500, { ok: false, error: error?.message || String(error) })
        }
      })
    },
  }
}

export default qawayCapturadorDevPlugin
