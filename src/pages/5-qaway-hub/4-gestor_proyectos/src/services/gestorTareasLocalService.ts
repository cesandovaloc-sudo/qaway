/**
 * Aislamiento por tenant del almacén local de tareas operativas.
 * =============================================================
 * `qaway-tasks-v1` es una clave legada y GLOBAL (localStorage). Cada tenant usa
 * su propia clave: no hay tenant privilegiado ni herencia de datos históricos.
 *
 * No hay tabla nueva: el almacén sigue siendo localStorage ( pendiente validar
 * cómo se poblarán estos registros ). Solo se resuelve la clave de acceso.
 */

import { tenantIdGpEnCache } from './gpPermisosService';

const CLAVE_LEGADA = 'qaway-tasks-v1';

/** Tenant resuelto en este momento (null mientras no se resolvió la sesión). */
export function tenantIdTareasLocal(): string | null {
  return tenantIdGpEnCache();
}

/** Clave efectiva según el tenant autenticado (fail-closed: sin tenant ⇒ clave propia). */
export function claveTareasLocal(): string {
  const tenantId = tenantIdGpEnCache();
  if (!tenantId) return `${CLAVE_LEGADA}::__sin_tenant__`;
  return `${CLAVE_LEGADA}::${tenantId}`;
}
