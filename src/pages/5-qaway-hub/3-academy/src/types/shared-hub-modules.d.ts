/**
 * Declaraciones para módulos JavaScript compartidos del Hub que Academy importa
 * desde fuera de su `src` (config/auth, router/sessionCache).
 *
 * Existen porque el tsconfig de Academy solo incluye `src` y compila con
 * `strict`, mientras que esos archivos viven en el árbol JS del Hub y no
 * publican tipos propios. Las firmas reflejan la implementación real; si esos
 * módulos cambian, este archivo debe acompañarlos.
 */

declare module '*/config/auth' {
  export const ADMIN_EMAILS: string[]
  export function isSuperAdmin(email?: string | null): boolean
  export function getAuthUser(): {
    token: string
    email: string
    role: string
    isAdmin: boolean
  } | null
  export function logoutUser(): void
}

declare module '*/router/sessionCache' {
  interface SesionCompartidaResult {
    data: {
      session: import('@supabase/supabase-js').Session | null
    }
    error: unknown
  }

  export function getSesionCompartida(): Promise<SesionCompartidaResult>
  export function invalidarSesionCompartida(): void
  export function consultaCacheada<T>(
    key: string,
    loader: () => Promise<T>,
    ttl?: number,
  ): Promise<T>
  export function invalidarCacheClave(key: string): void
  export function invalidarCacheAcceso(): void
}
