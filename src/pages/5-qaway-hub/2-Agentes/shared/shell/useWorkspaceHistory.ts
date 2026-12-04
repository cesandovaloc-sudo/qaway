import { useState, useCallback, useMemo, useRef } from 'react'

const HISTORY_LIMIT = 100

export interface HistoryState<T> {
  past: T[]
  present: T
  future: T[]
}

/** Empuja un nuevo estado al historial, limpiando future y respetando el límite. */
export function pushHistory<T>(state: HistoryState<T>, next: T, limit = HISTORY_LIMIT): HistoryState<T> {
  if (Object.is(next, state.present)) return state
  return {
    past: [...state.past, state.present].slice(-limit),
    present: next,
    future: [],
  }
}

/** Retrocede un paso en el historial (Undo). */
export function undoHistory<T>(state: HistoryState<T>): HistoryState<T> {
  if (state.past.length === 0) return state
  const previous = state.past[state.past.length - 1]
  if (previous === undefined) return state
  return {
    past: state.past.slice(0, -1),
    present: previous,
    future: [state.present, ...state.future],
  }
}

/** Avanza un paso en el historial (Redo). */
export function redoHistory<T>(state: HistoryState<T>): HistoryState<T> {
  if (state.future.length === 0) return state
  const next = state.future[0]
  if (next === undefined) return state
  return {
    past: [...state.past, state.present],
    present: next,
    future: state.future.slice(1),
  }
}

/**
 * Hook de historial Undo/Redo real con seguimiento de cambios pendientes
 * respecto al último snapshot guardado en Supabase.
 */
export function useWorkspaceHistory<T>(initialValue: T) {
  const [history, setHistory] = useState<HistoryState<T>>(() => ({
    past: [],
    present: initialValue,
    future: [],
  }))
  const [savedSnapshot, setSavedSnapshot] = useState<string>(() => JSON.stringify(initialValue))
  const presentRef = useRef<T>(history.present)
  presentRef.current = history.present

  const setPresent = useCallback((updater: T | ((prev: T) => T)) => {
    setHistory(prev => {
      const next = typeof updater === 'function'
        ? (updater as (p: T) => T)(prev.present)
        : updater
      return pushHistory(prev, next)
    })
  }, [])

  const undo = useCallback(() => {
    setHistory(prev => undoHistory(prev))
  }, [])

  const redo = useCallback(() => {
    setHistory(prev => redoHistory(prev))
  }, [])

  const markSaved = useCallback((value?: T) => {
    const target = value !== undefined ? value : presentRef.current
    setSavedSnapshot(JSON.stringify(target))
  }, [])

  const resetHistory = useCallback((nextValue: T) => {
    setHistory({ past: [], present: nextValue, future: [] })
    setSavedSnapshot(JSON.stringify(nextValue))
  }, [])

  const isDirty = useMemo(
    () => JSON.stringify(history.present) !== savedSnapshot,
    [history.present, savedSnapshot],
  )

  return {
    present: history.present,
    setPresent,
    undo,
    redo,
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
    isDirty,
    markSaved,
    resetHistory,
  }
}
