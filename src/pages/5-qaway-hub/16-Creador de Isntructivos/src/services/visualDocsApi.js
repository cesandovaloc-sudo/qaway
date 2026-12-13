/**
 * Capa de servicios de Qaway Visual Docs.
 *
 * Unico punto de contacto con el motor Python. El navegador nunca ejecuta
 * comandos: solo llama a las rutas del puente local de desarrollo
 * (`/__local/visual-docs`, ver vite.config.js) que reenvia a
 * `scripts/visual-docs/server.py` en 127.0.0.1:4321.
 */

export const API_BASE = '/__local/visual-docs'

const OFFLINE_MESSAGE =
  'El motor local no responde. Enciéndelo con `python scripts/visual-docs/server.py` y vuelve a intentarlo.'

export function artifactUrl(relativePath) {
  if (!relativePath) return null
  return `${API_BASE}${relativePath}`
}

async function parse(response) {
  const text = await response.text()
  try {
    return JSON.parse(text)
  } catch {
    throw new Error(OFFLINE_MESSAGE)
  }
}

async function request(path, options) {
  let response
  try {
    response = await fetch(`${API_BASE}${path}`, options)
  } catch {
    throw new Error(OFFLINE_MESSAGE)
  }
  const data = await parse(response)
  if (!response.ok || data.ok === false) {
    throw new Error(data.error || `El motor respondió con estado ${response.status}.`)
  }
  return data
}

export function fetchState() {
  return request('/api/state')
}

export function saveProcedure(payload) {
  return request('/api/save', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
}

export function runProcedure(id, force = false) {
  return request('/api/run', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id, force }),
  })
}

export function fetchDocxPreview(id) {
  return request(`/api/docx-preview?procedure=${encodeURIComponent(id)}`)
}

export function formatBytes(bytes) {
  if (!bytes && bytes !== 0) return '—'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export function formatDate(iso) {
  if (!iso) return '—'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return date.toLocaleString('es-PE', { dateStyle: 'medium', timeStyle: 'short' })
}

export const FORMAT_LABELS = {
  html: 'HTML',
  pdf: 'PDF',
  docx: 'DOCX',
  mp4: 'MP4',
}
