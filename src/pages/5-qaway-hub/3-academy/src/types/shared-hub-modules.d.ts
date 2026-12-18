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

declare module '*/config/paises' {
  export interface PaisConfig {
    nombre: string
    codigo: string
    dial: string
    rucDigitos: number | null
    dniLabel: string
    dniDigitos: number | null
    minDigitos: number | null
    maxDigitos: number | null
  }
  export const PAISES: PaisConfig[]
}

declare module '*/y-librerías/services/imageOptimization' {
  export interface ImagenOptimizada {
    blob: Blob
    fileName: string
    width: number
    height: number
    bytes: number
    originalBytes: number
    mode: 'avatar' | 'general'
  }
  export function esImagenPermitida(file: File): boolean
  export function optimizarImagen(file: File, opciones?: Record<string, unknown>): Promise<ImagenOptimizada>
  export function optimizarAvatar(file: File, opciones?: Record<string, unknown>): Promise<ImagenOptimizada>
}

declare module '*/components/auth/UpdatePasswordCard' {
  import type { ComponentType, ReactNode } from 'react'
  import type { SupabaseClient } from '@supabase/supabase-js'

  export interface UpdatePasswordCardProps {
    fullWidth?: boolean
    supabaseClient: SupabaseClient
    title?: string
    subtitle?: string
    submitLabel?: string
    recoveryEmail?: string
    headerAction?: ReactNode
    locked?: boolean
    lockedNote?: ReactNode
    onSuccess?: () => void
  }

  export function hasPendingPasswordChange(user: unknown): boolean
  const UpdatePasswordCard: ComponentType<UpdatePasswordCardProps>
  export default UpdatePasswordCard
}

declare module '*/1-crm/src/shared/components/AppSwitcherDropdown' {
  import type { ComponentType } from 'react'

  export interface AppSwitcherDropdownProps {
    isOpen: boolean
    onClose: () => void
    allowedAppSlugs?: string[] | null
  }

  export const AppSwitcherDropdown: ComponentType<AppSwitcherDropdownProps>
}
