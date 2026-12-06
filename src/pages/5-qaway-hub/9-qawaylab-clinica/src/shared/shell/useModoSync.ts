import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

export type ModoSync = 'auto' | 'manual'

export interface ModoSyncState {
  modo: ModoSync
  canUndo: boolean
  canRedo: boolean
  historySize: number
  futureSize: number
}

export interface UseModoSyncOptions<TSnapshot> {
  initialMode?: ModoSync
  /** Snapshot inicial para inicializar la pila de undo. */
  initialSnapshot?: TSnapshot
  /** LÃ­mite mÃ¡ximo de pasos en historial. */
  maxHistory?: number
  /** Callback opcional para persistir cuando el modo es auto. */
  onAutoPersist?: (snapshot: TSnapshot) => void | Promise<void>
}

export interface UseModoSyncResult<TSnapshot> extends ModoSyncState {
  setModo: (modo: ModoSync) => void
  toggleModo: () => void
  /** Registra un snapshot "antes del cambio" para poder deshacer. */
  recordSnapshot: (snapshot: TSnapshot) => void
  /** Deshace y retorna el snapshot a aplicar (o null si no hay). */
  undo: (currentSnapshot: TSnapshot) => TSnapshot | null
  /** Rehace y retorna el snapshot a aplicar (o null si no hay). */
  redo: (currentSnapshot: TSnapshot) => TSnapshot | null
  /** Limpia historial. */
  clearHistory: () => void
  /** En modo auto persiste el snapshot actual; en manual solo marca dirty-state lÃ³gico. */
  commit: (snapshot: TSnapshot) => Promise<void>
}

/**
 * Hook compartido de sincronizaciÃ³n para mÃ³dulos del panel clÃ­nico.
 * Soporta modo auto/manual y una pila Undo/Redo en memoria tipada.
 * Listo para conectarse a la UI (SaveHistoryToolbar) en la fase visual posterior.
 */
export function useModoSync<TSnapshot = unknown>(
  options: UseModoSyncOptions<TSnapshot> = {},
): UseModoSyncResult<TSnapshot> {
  const { initialMode = 'manual', initialSnapshot, maxHistory = 50, onAutoPersist } = options

  const [modo, setModoState] = useState<ModoSync>(initialMode)
  const pastRef = useRef<TSnapshot[]>(initialSnapshot !== undefined ? [initialSnapshot] : [])
  const futureRef = useRef<TSnapshot[]>([])
  const [sizes, setSizes] = useState({ history: pastRef.current.length, future: 0 })

  const syncSizes = useCallback(() => {
    setSizes({ history: pastRef.current.length, future: futureRef.current.length })
  }, [])

  const setModo = useCallback((next: ModoSync) => {
    setModoState(next)
  }, [])

  const toggleModo = useCallback(() => {
    setModoState((prev) => (prev === 'auto' ? 'manual' : 'auto'))
  }, [])

  const recordSnapshot = useCallback((snapshot: TSnapshot) => {
    const nextPast = [...pastRef.current, snapshot]
    pastRef.current = nextPast.length > maxHistory ? nextPast.slice(nextPast.length - maxHistory) : nextPast
    futureRef.current = []
    syncSizes()
  }, [maxHistory, syncSizes])

  const undo = useCallback((currentSnapshot: TSnapshot): TSnapshot | null => {
    const past = pastRef.current
    if (past.length === 0) return null
    const previous = past[past.length - 1] as TSnapshot
    pastRef.current = past.slice(0, -1)
    futureRef.current = [currentSnapshot, ...futureRef.current]
    syncSizes()
    return previous
  }, [syncSizes])

  const redo = useCallback((currentSnapshot: TSnapshot): TSnapshot | null => {
    const future = futureRef.current
    if (future.length === 0) return null
    const next = future[0] as TSnapshot
    futureRef.current = future.slice(1)
    pastRef.current = [...pastRef.current, currentSnapshot]
    syncSizes()
    return next
  }, [syncSizes])

  const clearHistory = useCallback(() => {
    pastRef.current = []
    futureRef.current = []
    syncSizes()
  }, [syncSizes])

  const commit = useCallback(async (snapshot: TSnapshot) => {
    if (modo === 'auto' && onAutoPersist) {
      await onAutoPersist(snapshot)
    }
  }, [modo, onAutoPersist])

  // Permite que un consumidor futuro sincronice modo por evento global si se desea.
  useEffect(() => {
    // Punto de extensiÃ³n: escuchar evento global de modo sync en fase visual.
    return () => undefined
  }, [])

  return useMemo(() => ({
    modo,
    canUndo: sizes.history > 0,
    canRedo: sizes.future > 0,
    historySize: sizes.history,
    futureSize: sizes.future,
    setModo,
    toggleModo,
    recordSnapshot,
    undo,
    redo,
    clearHistory,
    commit,
  }), [modo, sizes.history, sizes.future, setModo, toggleModo, recordSnapshot, undo, redo, clearHistory, commit])
}

