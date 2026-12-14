import type { ClinicaVerticalSlug } from './verticals'

export type ClinicaModuleSlug =
  | 'resumen'
  | 'pacientes'
  | 'vacunas'
  | 'recordatorios'
  | 'citas'
  | 'cobros'
  | 'configuracion'

export const HUB_CLINICA_BASE = '/hub/clinica'

export function isHubRuntime(pathname: string = typeof window !== 'undefined' ? window.location.pathname : ''): boolean {
  return pathname.startsWith(HUB_CLINICA_BASE)
}

/**
 * Resuelve el prefijo base según el contexto de ejecución:
 * - Dentro de 1-qawaylab-web (Hub): `/hub/clinica`
 * - Modo independiente (standalone): ``
 */
export function resolveRouteBase(pathname: string = typeof window !== 'undefined' ? window.location.pathname : ''): string {
  return isHubRuntime(pathname) ? HUB_CLINICA_BASE : ''
}

export function buildHomeUrl(pathname?: string): string {
  const base = resolveRouteBase(pathname)
  return base || '/'
}

export function buildVerticalHomeUrl(slug: ClinicaVerticalSlug, pathname?: string): string {
  return `${resolveRouteBase(pathname)}/${slug}`
}

export function buildLoginUrl(pathname?: string, verticalSlug?: ClinicaVerticalSlug): string {
  const base = resolveRouteBase(pathname)
  if (verticalSlug) return `${base}/${verticalSlug}/login`
  return `${base}/login`
}

export function buildPanelUrl(pathname?: string): string {
  return `${resolveRouteBase(pathname)}/panel`
}

export function buildModuleUrl(slug: ClinicaModuleSlug, pathname?: string): string {
  if (slug === 'resumen') return buildPanelUrl(pathname)
  return `${resolveRouteBase(pathname)}/${slug}`
}

export function buildPatientDetailUrl(patientId: string, pathname?: string): string {
  return `${resolveRouteBase(pathname)}/paciente/${patientId}`
}

export function buildPublicRecordUrl(token: string, pathname?: string): string {
  return `${resolveRouteBase(pathname)}/expediente/${token}`
}

export function resolveModuleFromPath(pathname: string): ClinicaModuleSlug {
  const clean = pathname.startsWith(HUB_CLINICA_BASE)
    ? pathname.slice(HUB_CLINICA_BASE.length) || '/'
    : pathname

  if (clean.startsWith('/pacientes') || clean.startsWith('/paciente/')) return 'pacientes'
  if (clean.startsWith('/vacunas')) return 'vacunas'
  if (clean.startsWith('/recordatorios')) return 'recordatorios'
  if (clean.startsWith('/citas')) return 'citas'
  if (clean.startsWith('/cobros')) return 'cobros'
  if (clean.startsWith('/configuracion')) return 'configuracion'
  return 'resumen'
}
