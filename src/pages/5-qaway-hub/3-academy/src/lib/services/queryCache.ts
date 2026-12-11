/**
 * Cache en memoria con deduplicación de peticiones para la capa de datos.
 *
 * Objetivo: evitar que varias pantallas (Panel, CourseHub, Certificados,
 * LessonV2…) disparen la misma consulta al mismo tiempo y permitir reutilizar
 * resultados durante unos segundos.
 *
 * Reglas:
 * - `getQuery` deduplica peticiones en vuelo por clave y guarda el resultado
 *   durante `ttlMs`.
 * - `invalidateQuery(prefix)` elimina todas las claves que empiezan por el
 *   prefijo. Si había una petición en vuelo, se marca su época para que no
 *   contamine el cache al resolverse (así no se guarda un valor viejo).
 * - Nunca cachea errores: solo se almacenan resultados resueltos.
 */

interface CacheEntry {
  value: unknown
  expiresAt: number
}

const entries = new Map<string, CacheEntry>()
const inFlight = new Map<string, Promise<unknown>>()
const epochs = new Map<string, number>()

export function tenantCacheKey(key: string, tenantId: string | null = null): string {
  return `tenant:${tenantId ?? 'global'}:${key}`
}

/**
 * Ejecuta `loader` con cache y deduplicación.
 */
export function getQuery<T>(key: string, loader: () => Promise<T>, ttlMs: number): Promise<T> {
  const now = Date.now()
  const cached = entries.get(key)
  if (cached && cached.expiresAt > now) {
    return Promise.resolve(cached.value as T)
  }

  const pending = inFlight.get(key)
  if (pending) return pending as Promise<T>

  const epoch = epochs.get(key) ?? 0
  const promise = loader()
    .then((value) => {
      // Si la clave se invalidó mientras la petición estaba en vuelo, no
      // guardamos el resultado para no servir datos viejos.
      if ((epochs.get(key) ?? 0) === epoch) {
        entries.set(key, { value, expiresAt: Date.now() + ttlMs })
      }
      return value
    })
    .finally(() => {
      if (inFlight.get(key) === promise) inFlight.delete(key)
    })

  inFlight.set(key, promise)
  return promise
}

/**
 * Invalida todas las claves que empiecen por `prefix`.
 */
export function invalidateQuery(prefix: string): void {
  for (const key of Array.from(entries.keys())) {
    if (key.startsWith(prefix) || key.includes(`:${prefix}`)) entries.delete(key)
  }

  for (const key of Array.from(inFlight.keys())) {
    if (!key.startsWith(prefix) && !key.includes(`:${prefix}`)) continue
    epochs.set(key, (epochs.get(key) ?? 0) + 1)
    inFlight.delete(key)
  }
}

/** Limpia todo el cache (útil en pruebas o al cerrar sesión). */
export function clearQueryCache(): void {
  entries.clear()
  inFlight.clear()
  epochs.clear()
}
