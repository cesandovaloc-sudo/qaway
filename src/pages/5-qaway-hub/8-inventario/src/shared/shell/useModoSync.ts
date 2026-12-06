import { useCallback, useState } from 'react'

export type SyncMode = 'manual' | 'auto'

const STORAGE_KEY = 'qaway.inventario.modoSync'

export function useModoSync(defaultMode: SyncMode = 'manual') {
  const [modoSync, setModoSyncState] = useState<SyncMode>(() => {
    if (typeof window === 'undefined') return defaultMode
    const stored = window.localStorage.getItem(STORAGE_KEY)
    return stored === 'auto' || stored === 'manual' ? stored : defaultMode
  })

  const setModoSync = useCallback((mode: SyncMode) => {
    setModoSyncState(mode)
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(STORAGE_KEY, mode)
    }
  }, [])

  return {
    modoSync,
    isManual: modoSync === 'manual',
    setModoSync,
  }
}
