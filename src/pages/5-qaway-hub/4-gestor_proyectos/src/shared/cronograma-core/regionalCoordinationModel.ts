/**
 * Utilidades de cobertura regional del proyecto.
 *
 * Este módulo no contiene regiones, macro-regiones ni coordinadores: son datos
 * del tenant y se cargan desde `gp_sedes`. Aquí solo viven la normalización de
 * claves y el agrupamiento de las regiones que llegan de la base.
 */

/** Valor de región para registros transversales que aplican a todas las regiones del proyecto */
export const MULTI_REGION_VALUE = 'Todas las Regiones';

export interface RegionGroup {
  id: string;
  name: string;
  regiones: string[];
}

/**
 * Construye el grupo de regiones a partir de las sedes cargadas del tenant.
 * Devuelve un solo grupo para que el selector conserve su estructura de
 * encabezado desplegable con las regiones reales del proyecto.
 */
export const buildRegionGroups = (
  regiones: Array<string | null | undefined>
): RegionGroup[] => {
  const unicas = Array.from(
    new Set(
      regiones
        .map((region) => String(region ?? '').trim())
        .filter((region) => region.length > 0)
    )
  ).sort((a, b) => a.localeCompare(b, 'es'));

  if (unicas.length === 0) return [];
  return [{ id: 'regiones', name: 'Regiones del proyecto', regiones: unicas }];
};

/** Clave de región insensible a acentos/espacios. */
export const normalizeRegionKey = (region: string | null | undefined): string =>
  String(region ?? '')
    .toUpperCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
