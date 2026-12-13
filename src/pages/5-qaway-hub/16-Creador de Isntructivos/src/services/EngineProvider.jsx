import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { fetchState, runProcedure, saveProcedure } from './visualDocsApi'

const EngineContext = createContext(null)

/**
 * Estado compartido del motor: una sola lectura de `/api/state` para todas las
 * vistas (regla de deduplicación por recurso) y refresco tras guardar o ejecutar.
 */
export function EngineProvider({ children }) {
  const [state, setState] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [job, setJob] = useState(null)

  const refresh = useCallback(async () => {
    setLoading(true)
    try {
      const data = await fetchState()
      setState(data)
      setError('')
      return data
    } catch (cause) {
      setState(null)
      setError(cause.message)
      return null
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

  const save = useCallback(
    async (payload) => {
      const data = await saveProcedure(payload)
      await refresh()
      return data
    },
    [refresh],
  )

  const run = useCallback(
    async (id, force = false) => {
      setJob({ id, phase: 'running', force })
      try {
        const data = await runProcedure(id, force)
        await refresh()
        return data
      } finally {
        setJob(null)
      }
    },
    [refresh],
  )

  const value = useMemo(
    () => ({
      state,
      procedures: state?.procedures || [],
      templates: state?.templates || [],
      engine: state?.engine || null,
      online: Boolean(state?.ok),
      error,
      loading,
      job,
      refresh,
      save,
      run,
    }),
    [state, error, loading, job, refresh, save, run],
  )

  return <EngineContext.Provider value={value}>{children}</EngineContext.Provider>
}

export function useEngine() {
  const context = useContext(EngineContext)
  if (!context) throw new Error('useEngine debe usarse dentro de EngineProvider.')
  return context
}
