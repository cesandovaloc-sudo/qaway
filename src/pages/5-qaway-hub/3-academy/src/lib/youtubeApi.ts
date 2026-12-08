/**
 * Cargador único de la IFrame Player API de YouTube para Academy.
 *
 * Reglas:
 * - Un solo `<script>` por documento (id fijo) y una sola promesa compartida.
 * - Nunca sobrescribe `window.onYouTubeIframeAPIReady`: encadena el handler
 *   previo para no romper a otros consumidores (por ejemplo el reproductor V1).
 * - Expone el fallo con una promesa rechazada y permite reintentar limpiando
 *   el estado y el script roto.
 */

const SCRIPT_ID = 'qaway-youtube-iframe-api'
const SCRIPT_SRC = 'https://www.youtube.com/iframe_api'

export interface YTPlayerState {
  UNSTARTED: number
  ENDED: number
  PLAYING: number
  PAUSED: number
  BUFFERING: number
  CUED: number
}

export interface YTPlayerInstance {
  getDuration: () => number
  getCurrentTime: () => number
  getVideoLoadedFraction?: () => number
  getVolume?: () => number
  isMuted?: () => boolean
  getPlaybackRate?: () => number
  getAvailablePlaybackRates?: () => number[]
  getPlaybackQuality?: () => string
  getAvailableQualityLevels?: () => string[]
  setVolume?: (vol: number) => void
  mute?: () => void
  unMute?: () => void
  setPlaybackRate?: (rate: number) => void
  setPlaybackQuality?: (quality: string) => void
  playVideo?: () => void
  pauseVideo?: () => void
  seekTo?: (seconds: number, allowSeekAhead?: boolean) => void
  destroy?: () => void
}

export interface YTNamespace {
  loaded?: number
  PlayerState?: YTPlayerState
  Player: new (element: HTMLElement | string, options: Record<string, unknown>) => YTPlayerInstance
}

type YouTubeWindow = Window & {
  YT?: YTNamespace
  onYouTubeIframeAPIReady?: (() => void) | null
}

let apiPromise: Promise<YTNamespace> | null = null

function getYouTubeWindow(): YouTubeWindow {
  return window as unknown as YouTubeWindow
}

/**
 * Resuelve cuando `window.YT.Player` está disponible. Reutiliza la promesa en
 * vuelo y el script existente para que varios reproductores convivan.
 */
export function loadYouTubeIframeApi(): Promise<YTNamespace> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('La API de YouTube requiere un navegador'))
  }

  const win = getYouTubeWindow()
  if (win.YT?.Player) return Promise.resolve(win.YT)
  if (apiPromise) return apiPromise

  apiPromise = new Promise<YTNamespace>((resolve, reject) => {
    const previousHandler = win.onYouTubeIframeAPIReady ?? null

    const handleReady = () => {
      // Encadenar, nunca reemplazar, el handler que ya existiera.
      try {
        previousHandler?.()
      } catch (err) {
        console.error('Error en onYouTubeIframeAPIReady previo:', err)
      }

      const api = win.YT
      if (api?.Player) {
        resolve(api)
      } else {
        apiPromise = null
        reject(new Error('La API de YouTube cargó pero no expuso el reproductor'))
      }
    }

    win.onYouTubeIframeAPIReady = handleReady

    let script = document.getElementById(SCRIPT_ID) as HTMLScriptElement | null
    if (!script) {
      script = document.createElement('script')
      script.id = SCRIPT_ID
      script.src = SCRIPT_SRC
      script.async = true
      document.head.appendChild(script)
    }

    const handleError = () => {
      script?.remove()
      if (win.onYouTubeIframeAPIReady === handleReady) {
        win.onYouTubeIframeAPIReady = previousHandler
      }
      apiPromise = null
      reject(
        new Error(
          'No se pudo cargar la API de YouTube. Revisa tu conexión o desactiva bloqueadores para este sitio.',
        ),
      )
    }

    script.addEventListener('error', handleError, { once: true })

    // El script pudo haber terminado de cargar entre la comprobación inicial y
    // el registro del handler: resolvemos sin esperar al callback global.
    if (win.YT?.Player) {
      script.removeEventListener('error', handleError)
      if (win.onYouTubeIframeAPIReady === handleReady) {
        win.onYouTubeIframeAPIReady = previousHandler
      }
      resolve(win.YT)
    }
  })

  return apiPromise
}
