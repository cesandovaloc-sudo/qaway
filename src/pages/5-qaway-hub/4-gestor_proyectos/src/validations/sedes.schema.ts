import type { ValidationResult } from './cronograma.schema';

export interface SedePayload {
  id?: string | undefined;
  name: string;
  code?: string | undefined;
  /** Tipo definido por el tenant (gp_sedes.tipo_codigo). */
  unitType?: string | undefined;
  region?: string | undefined;
}

export function validateSedePayload(input: SedePayload): ValidationResult<SedePayload> {
  const errors: string[] = [];
  const name = (input.name || '').trim();
  if (!name) {
    errors.push('El nombre de la sede es obligatorio.');
  }
  if (input.unitType && (input.unitType.trim() === '' || input.unitType.length > 40)) {
    errors.push('El tipo de sede no es válido.');
  }
  return errors.length > 0 ? { ok: false, errors } : { ok: true, data: { ...input, name } };
}
