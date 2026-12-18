import { useState, useEffect, useCallback, useRef } from 'react'
import { handleAuthError } from '@/lib/auth'

interface UseDataResult<T> {
  data: T | null
  loading: boolean
  error: string | null
  refetch: () => Promise<void>
}

interface UseDataOptions {
  enabled?: boolean
}

export function useData<T>(
  fetcher: () => Promise<T>,
  deps: unknown[] = [],
  initialData?: T | null,
  options?: UseDataOptions
): UseDataResult<T> {
  const enabled = options?.enabled ?? true

  const [data, setData] = useState<T | null>(initialData ?? null)
  const [loading, setLoading] = useState(
    enabled && (initialData === undefined || initialData === null)
  )
  const [error, setError] = useState<string | null>(null)

  const requestIdRef = useRef(0)
  const mountedRef = useRef(true)
  const dataRef = useRef<T | null>(initialData ?? null)

  useEffect(() => {
    dataRef.current = data
  }, [data])

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const execute = useCallback(async () => {
    if (!enabled) {
      setLoading(false)
      return
    }

    const requestId = ++requestIdRef.current
    setError(null)

    if (dataRef.current === null && (initialData === undefined || initialData === null)) {
      setLoading(true)
    }

    try {
      const result = await fetcher()
      // Ignorar respuestas obsoletas o tras desmontaje (carrera de contexto tenant)
      if (!mountedRef.current) return
      if (requestId !== requestIdRef.current) return
      setData(result)
    } catch (err) {
      if (!mountedRef.current) return
      if (requestId !== requestIdRef.current) return
      const message = err instanceof Error ? err.message : String(err) || 'Error al cargar datos'
      setError(message)
      console.error('Data fetch error:', err)
      // Si el error es por sesión expirada, forzar cierre de sesión
      // para que los layouts redirijan a /acceder
      handleAuthError(err).catch(() => {})
    } finally {
      if (mountedRef.current && requestId === requestIdRef.current) {
        setLoading(false)
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, ...deps])

  useEffect(() => {
    if (!enabled) {
      setLoading(false)
      return
    }
    execute()
  }, [execute, enabled])

  return { data, loading, error, refetch: execute }
}
