/**
 * Rutas canónicas y slugs de dominio para el módulo Agenda (8-qawaylab-agenda).
 * Soporta ejecución acoplada al Hub (/hub/agenda) y ejecución independiente (/).
 */

export const AGENDA_BASE_PATH = '/hub/agenda' as const

export function getAgendaBasePath(): string {
  if (typeof window !== 'undefined' && window.location.pathname.startsWith(AGENDA_BASE_PATH)) {
    return AGENDA_BASE_PATH
  }
  return ''
}

export type AgendaModuleId = 'inicio' | 'panel' | 'reservas' | 'gestion'

export const MODULE_ROUTES: Record<AgendaModuleId, string> = {
  inicio: AGENDA_BASE_PATH,
  panel: `${AGENDA_BASE_PATH}/panel`,
  reservas: `${AGENDA_BASE_PATH}/reservas`,
  gestion: `${AGENDA_BASE_PATH}/gestion`,
}

export function buildModuleUrl(moduleId: AgendaModuleId): string {
  const base = getAgendaBasePath()
  if (moduleId === 'inicio') return base || '/'
  return `${base}/${moduleId}`
}

export function buildPublicBookingUrl(slug: string, eventSlug?: string): string {
  const base = getAgendaBasePath()
  const safeSlug = encodeURIComponent(slug.trim() || 'demo')
  if (eventSlug && eventSlug.trim()) {
    return `${base}/${safeSlug}/${encodeURIComponent(eventSlug.trim())}`
  }
  return `${base}/${safeSlug}`
}

export function buildManageBookingUrl(token: string): string {
  const base = getAgendaBasePath()
  return `${base}/gestionar/${encodeURIComponent(token.trim())}`
}

export function resolveModuleFromPath(pathname: string): AgendaModuleId {
  const normalized = pathname.replace(/\/+$/, '')
  if (
    normalized === '' ||
    normalized === '/' ||
    normalized === AGENDA_BASE_PATH ||
    normalized === `${AGENDA_BASE_PATH}/inicio`
  ) {
    return 'inicio'
  }
  if (normalized.startsWith(`${AGENDA_BASE_PATH}/panel`) || normalized.startsWith('/panel')) {
    return 'panel'
  }
  if (
    normalized.startsWith(`${AGENDA_BASE_PATH}/gestionar`) ||
    normalized.startsWith(`${AGENDA_BASE_PATH}/gestion`) ||
    normalized.startsWith('/gestionar') ||
    normalized.startsWith('/gestion')
  ) {
    return 'gestion'
  }
  return 'reservas'
}
