import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { extractVideoId } from '@/lib/services/video'
import { isLocallyComplete } from '@/lib/services/progress'
import { updateLessonProgressV2 } from '@/lib/services/progressV2'
import {
  loadYouTubeIframeApi,
  type YTNamespace,
  type YTPlayerInstance,
} from '@/lib/youtubeApi'

const HEARTBEAT_INTERVAL = 15000
const TICK_INTERVAL = 500

const YT_PLAYER_VARS = {
  controls: 0,
  rel: 0,
  modestbranding: 1,
  iv_load_policy: 3,
  cc_load_policy: 1,
  fs: 0,
  disablekb: 0,
  hl: 'es',
  playsinline: 1,
  origin: typeof window !== 'undefined' ? window.location.origin : '',
}

const YT_ERROR_MESSAGES: Record<number, string> = {
  2: 'El enlace del video no es válido.',
  5: 'El reproductor HTML5 no pudo reproducir este video.',
  100: 'El video no existe o es privado.',
  101: 'El dueño del video no permite reproducirlo embebido.',
  150: 'El dueño del video no permite reproducirlo embebido.',
}

export type PlayerContainerRef = (node: HTMLDivElement | null) => void

export interface VideoProgressV2State {
  /** Callback ref estable: se conecta al contenedor React que aloja al player. */
  playerContainerRef: PlayerContainerRef
  playerReady: boolean
  isPlaying: boolean
  currentTime: number
  duration: number
  bufferedPct: number
  completed: boolean
  progressPct: number
  isFullscreen: boolean
  volume: number
  isMuted: boolean
  playbackRate: number
  availablePlaybackRates: number[]
  playbackQuality: string
  availableQualities: string[]
  /** Mensaje visible cuando la API o el video fallan. `null` si todo va bien. */
  playerError: string | null
  togglePlay: () => void
  pause: () => void
  seekTo: (seconds: number) => void
  seekBy: (deltaSeconds: number) => void
  toggleMute: () => void
  setVolume: (nextVolume: number) => void
  setPlaybackRate: (nextRate: number) => void
  setPlaybackQuality: (nextQuality: string) => void
  toggleFullscreen: () => void
  /** Reintenta montar el reproductor y la API desde cero. */
  retry: () => void
  playerRef: RefObject<YTPlayerInstance | null>
}

/**
 * Reproductor V2: misma superficie de controles que V1, pero con un ciclo de
 * vida robusto:
 *
 * - El contenedor React es estable; el `<div>` que YouTube reemplaza es un hijo
 *   NO gestionado por React. Así `destroy()` puede restaurar el hijo sin que
 *   React pierda el contenedor padre.
 * - El ref es un callback ref, así el efecto se vuelve a ejecutar cuando el
 *   contenedor realmente se monta (evita crear el player en un nodo nulo).
 * - Un solo cargador de la API (`loadYouTubeIframeApi`).
 * - El progreso usa la RPC real `acad_update_lesson_progress` y se vuelca al
 *   pausar, al ocultar la pestaña, al desmontar y al cambiar de lección.
 */
export function useVideoProgressV2(
  videoUrl: string | null,
  lessonId: string | undefined,
  fullscreenTargetRef: RefObject<HTMLDivElement | null>,
): VideoProgressV2State {
  const { user } = useAuth()

  const [wrapperEl, setWrapperEl] = useState<HTMLDivElement | null>(null)
  const [playerReady, setPlayerReady] = useState(false)
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [bufferedPct, setBufferedPct] = useState(0)
  const [completed, setCompleted] = useState(false)
  const [progressPct, setProgressPct] = useState(0)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [volume, setVolumeState] = useState(() => {
    if (typeof localStorage === 'undefined') return 100
    const saved = localStorage.getItem('qaway_volume')
    const parsed = saved ? Number(saved) : 100
    return Number.isFinite(parsed) ? parsed : 100
  })
  const [isMuted, setIsMuted] = useState(false)
  const [playbackRate, setPlaybackRateState] = useState(1)
  const [availablePlaybackRates, setAvailablePlaybackRates] = useState<number[]>([1])
  const [playbackQuality, setPlaybackQualityState] = useState('auto')
  const [availableQualities, setAvailableQualities] = useState<string[]>([])
  const [playerError, setPlayerError] = useState<string | null>(null)
  const [retryToken, setRetryToken] = useState(0)

  const playerRef = useRef<YTPlayerInstance | null>(null)
  const lastFlushedRef = useRef(0)
  const maxReachedRef = useRef(0)

  const playerContainerRef = useCallback<PlayerContainerRef>((node) => {
    setWrapperEl(node)
  }, [])

  const flush = useCallback(
    async (position: number, total: number, forceComplete = false) => {
      if (!user?.id || !lessonId) return

      const safePosition = Number.isFinite(position) && position > 0 ? Math.floor(position) : 0
      const maxReached = Math.max(maxReachedRef.current, safePosition)
      maxReachedRef.current = maxReached

      const completedNow = forceComplete || isLocallyComplete(safePosition, total)
      if (!completedNow && maxReached <= lastFlushedRef.current) return
      lastFlushedRef.current = Math.max(lastFlushedRef.current, maxReached)

      try {
        const row = await updateLessonProgressV2(lessonId, {
          secondsWatched: maxReached,
          lastPosition: safePosition,
          completed: completedNow,
        })
        if (row?.completed) setCompleted(true)
      } catch (err) {
        console.error('Error guardando progreso V2:', err)
      }
    },
    [lessonId, user?.id],
  )

  const flushRef = useRef(flush)
  flushRef.current = flush

  // ─── Creación y destrucción del reproductor ───
  useEffect(() => {
    if (!videoUrl || !lessonId || !wrapperEl) return

    const videoId = extractVideoId(videoUrl)
    if (!videoId) {
      setPlayerError('El enlace del video no es válido.')
      return
    }

    let cancelled = false
    let player: YTPlayerInstance | null = null
    let host: HTMLDivElement | null = null

    maxReachedRef.current = 0
    lastFlushedRef.current = 0
    setPlayerReady(false)
    setPlayerError(null)
    setIsPlaying(false)
    setCurrentTime(0)
    setDuration(0)
    setBufferedPct(0)
    setProgressPct(0)
    setCompleted(false)

    function syncPlayerMeta(instance: YTPlayerInstance | null) {
      if (!instance) return
      setDuration(instance.getDuration?.() || 0)
      setVolumeState(instance.getVolume?.() ?? 100)
      setIsMuted(instance.isMuted?.() ?? false)
      setPlaybackRateState(instance.getPlaybackRate?.() ?? 1)
      setAvailablePlaybackRates(instance.getAvailablePlaybackRates?.() || [1])
      setPlaybackQualityState(instance.getPlaybackQuality?.() || 'auto')
      setAvailableQualities(instance.getAvailableQualityLevels?.() || [])
    }

    function teardown() {
      const activePlayer = player ?? playerRef.current
      if (activePlayer?.destroy) {
        try {
          activePlayer.destroy()
        } catch {
          /* destroy() puede fallar si el nodo ya salió del DOM */
        }
      }
      player = null
      playerRef.current = null
      if (host && host.parentNode) {
        host.parentNode.removeChild(host)
      }
      host = null
    }

    function handleStateChange(event: { data: number }) {
      const api = (window as unknown as { YT?: YTNamespace }).YT
      const state = api?.PlayerState
      const activePlayer = playerRef.current

      setIsPlaying(event.data === state?.PLAYING)

      if (event.data === state?.ENDED && activePlayer) {
        const time = activePlayer.getCurrentTime?.() || 0
        const total = activePlayer.getDuration?.() || 0
        setCurrentTime(time)
        setProgressPct(100)
        setCompleted(true)
        void flushRef.current(time, total, true)
      }

      if (event.data === state?.PAUSED && activePlayer) {
        const time = activePlayer.getCurrentTime?.() || 0
        const total = activePlayer.getDuration?.() || 0
        setCurrentTime(time)
        setProgressPct(total > 0 ? Math.round((time / total) * 100) : 0)
        void flushRef.current(time, total)
      }
    }

    async function setupPlayer() {
      try {
        const YT = await loadYouTubeIframeApi()
        if (cancelled || !wrapperEl) return

        // Hijo NO gestionado por React: YouTube lo reemplaza por el iframe y
        // `destroy()` lo restaura sin tocar el contenedor estable.
        host = document.createElement('div')
        host.className = 'h-full w-full'
        wrapperEl.appendChild(host)

        if (cancelled || !host.isConnected) {
          teardown()
          return
        }

        player = new YT.Player(host, {
          videoId,
          width: '100%',
          height: '100%',
          playerVars: YT_PLAYER_VARS,
          events: {
            onReady: () => {
              if (cancelled) return
              playerRef.current = player
              const savedVol = Number(localStorage.getItem('qaway_volume'))
              if (Number.isFinite(savedVol) && savedVol >= 0 && savedVol <= 100) {
                player?.setVolume?.(savedVol)
              }
              setPlayerReady(true)
              syncPlayerMeta(player)
            },
            onStateChange: handleStateChange,
            onError: (event: { data: number }) => {
              const message =
                YT_ERROR_MESSAGES[event.data] ||
                'No se pudo reproducir el video. Intenta de nuevo.'
              setPlayerError(message)
            },
            onPlaybackRateChange: (event: { data: number }) => {
              setPlaybackRateState(event.data || 1)
            },
            onPlaybackQualityChange: (event: { data: string }) => {
              setPlaybackQualityState(event.data || 'auto')
            },
            onApiChange: () => {
              syncPlayerMeta(playerRef.current)
            },
          },
        })
      } catch (err) {
        if (cancelled) return
        console.error('Error cargando reproductor de YouTube V2:', err)
        setPlayerError(
          err instanceof Error
            ? err.message
            : 'No se pudo cargar el reproductor de YouTube.',
        )
      }
    }

    void setupPlayer()

    return () => {
      cancelled = true
      const activePlayer = player ?? playerRef.current
      if (activePlayer) {
        const time = activePlayer.getCurrentTime?.() || 0
        const total = activePlayer.getDuration?.() || 0
        if (time > 0) {
          void flushRef.current(time, total, isLocallyComplete(time, total))
        }
      }
      teardown()
      setPlayerReady(false)
      setIsPlaying(false)
    }
  }, [videoUrl, lessonId, wrapperEl, retryToken])

  // ─── Tick de tiempo / buffer mientras el player esté listo ───
  useEffect(() => {
    if (!playerReady) return

    const id = setInterval(() => {
      const player = playerRef.current
      if (!player?.getCurrentTime) return
      const time = player.getCurrentTime() || 0
      const total = player.getDuration() || 0
      const loadedFraction = player.getVideoLoadedFraction?.() || 0
      maxReachedRef.current = Math.max(maxReachedRef.current, time)
      setCurrentTime(time)
      setDuration(total)
      setProgressPct(total > 0 ? Math.round((time / total) * 100) : 0)
      setBufferedPct(Math.max(0, Math.min(100, Math.round(loadedFraction * 100))))
      setVolumeState(player.getVolume?.() ?? 100)
      setIsMuted(player.isMuted?.() ?? false)
    }, TICK_INTERVAL)

    return () => clearInterval(id)
  }, [playerReady])

  // ─── Heartbeat mientras se reproduce ───
  useEffect(() => {
    if (!isPlaying || !playerReady) return

    const id = setInterval(() => {
      const player = playerRef.current
      if (!player?.getCurrentTime) return
      const time = player.getCurrentTime() || 0
      const total = player.getDuration() || 0
      setProgressPct(total > 0 ? Math.round((time / total) * 100) : 0)
      void flushRef.current(time, total)
    }, HEARTBEAT_INTERVAL)

    return () => clearInterval(id)
  }, [isPlaying, playerReady])

  // ─── Volcar progreso al ocultar la pestaña ───
  useEffect(() => {
    if (!playerReady) return

    const handleVisibility = () => {
      if (document.visibilityState !== 'hidden') return
      const player = playerRef.current
      if (!player?.getCurrentTime) return
      const time = player.getCurrentTime() || 0
      const total = player.getDuration() || 0
      void flushRef.current(time, total, isLocallyComplete(time, total))
    }

    document.addEventListener('visibilitychange', handleVisibility)
    return () => document.removeEventListener('visibilitychange', handleVisibility)
  }, [playerReady])

  // ─── Controles ───
  const togglePlay = useCallback(() => {
    const player = playerRef.current
    if (!player) return
    if (isPlaying) {
      player.pauseVideo?.()
    } else {
      player.playVideo?.()
    }
  }, [isPlaying])

  const pause = useCallback(() => {
    playerRef.current?.pauseVideo?.()
  }, [])

  const seekTo = useCallback((seconds: number) => {
    const player = playerRef.current
    if (!player?.seekTo) return
    const safeSeconds = Math.max(0, Math.min(player.getDuration?.() || 0, seconds))
    player.seekTo(safeSeconds, true)
    setCurrentTime(safeSeconds)
  }, [])

  const seekBy = useCallback((deltaSeconds: number) => {
    const player = playerRef.current
    if (!player?.getCurrentTime) return
    const time = player.getCurrentTime() || 0
    const total = player.getDuration() || 0
    const target = Math.max(0, Math.min(total, time + deltaSeconds))
    player.seekTo?.(target, true)
    setCurrentTime(target)
    setProgressPct(total > 0 ? Math.round((target / total) * 100) : 0)
  }, [])

  const toggleMute = useCallback(() => {
    const player = playerRef.current
    if (!player) return
    if (player.isMuted?.()) {
      player.unMute?.()
      setIsMuted(false)
      setVolumeState(player.getVolume?.() ?? 100)
    } else {
      player.mute?.()
      setIsMuted(true)
    }
  }, [])

  const setVolume = useCallback((nextVolume: number) => {
    const player = playerRef.current
    if (!player?.setVolume) return
    const safeVolume = Math.max(0, Math.min(100, nextVolume))
    player.setVolume(safeVolume)
    if (safeVolume === 0) {
      player.mute?.()
      setIsMuted(true)
    } else {
      player.unMute?.()
      setIsMuted(false)
    }
    setVolumeState(safeVolume)
    try {
      localStorage.setItem('qaway_volume', String(safeVolume))
    } catch {
      /* almacenamiento no disponible */
    }
  }, [])

  const setPlaybackRate = useCallback((nextRate: number) => {
    const player = playerRef.current
    if (!player?.setPlaybackRate) return
    player.setPlaybackRate(nextRate)
    setPlaybackRateState(nextRate)
  }, [])

  const setPlaybackQuality = useCallback((nextQuality: string) => {
    const player = playerRef.current
    if (!player?.setPlaybackQuality) return
    player.setPlaybackQuality(nextQuality)
    setPlaybackQualityState(nextQuality)
  }, [])

  const toggleFullscreen = useCallback(() => {
    const el = fullscreenTargetRef?.current
    if (!el) return
    if (!document.fullscreenElement) {
      el.requestFullscreen?.().then(() => setIsFullscreen(true)).catch(() => {})
    } else {
      document.exitFullscreen?.().then(() => setIsFullscreen(false)).catch(() => {})
    }
  }, [fullscreenTargetRef])

  useEffect(() => {
    const handler = () => setIsFullscreen(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', handler)
    return () => document.removeEventListener('fullscreenchange', handler)
  }, [])

  const retry = useCallback(() => {
    setRetryToken((token) => token + 1)
  }, [])

  return {
    playerContainerRef,
    playerReady,
    isPlaying,
    currentTime,
    duration,
    bufferedPct,
    completed,
    progressPct,
    isFullscreen,
    volume,
    isMuted,
    playbackRate,
    availablePlaybackRates,
    playbackQuality,
    availableQualities,
    playerError,
    togglePlay,
    pause,
    seekTo,
    seekBy,
    toggleMute,
    setVolume,
    setPlaybackRate,
    setPlaybackQuality,
    toggleFullscreen,
    retry,
    playerRef,
  }
}
