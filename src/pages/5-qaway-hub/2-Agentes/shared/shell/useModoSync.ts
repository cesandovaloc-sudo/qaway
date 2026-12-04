import { useState, useCallback } from 'react'

export type SyncMode = 'manual' | 'auto'

const SYNC_MODE_STORAGE_KEY = 'qaway_agentes_sync_mode_v1'

/** Lee la preferencia visual/operativa de sincronización desde localStorage. */
export function getSyncMode(): SyncMode {
  try {
    const raw = localStorage.getItem(SYNC_MODE_STORAGE_KEY)
    return raw === 'auto' ? 'auto' : 'manual'
  } catch {
    return 'manual'
  }
}

/** Guarda únicamente la preferencia de modo ('manual' | 'auto') en localStorage. */
export function setSyncMode(mode: SyncMode): void {
  try {
    localStorage.setItem(SYNC_MODE_STORAGE_KEY, mode)
  } catch {
    // Ignorar errores de cuota/entorno sin navegador
  }
}

/**
 * Hook estándar de sincronización (Sección 5.1):
 * - 'manual' (defecto): nada sube a Supabase hasta pulsar Guardar.
 * - 'auto': sincroniza cambios válidos automáticamente con debounce seguro.
 */
export function useModoSync(): {
  mode: SyncMode
  setMode: (next: SyncMode) => void
  isManual: boolean
  isAuto: boolean
} {
  const [mode, setModeState] = useState<SyncMode>(() => getSyncMode())

  const setMode = useCallback((next: SyncMode) => {
    setSyncMode(next)
    setModeState(next)
  }, [])

  return {
    mode,
    setMode,
    isManual: mode === 'manual',
    isAuto: mode === 'auto',
  }
}
