import type { ValidationResult } from './cronograma.schema';

export interface SedePayload {
  id?: string | undefined;
  name: string;
  code?: string | undefined;
  unitType?: 'dre' | 'ugel' | string | undefined;
  region?: string | undefined;
}

export function validateSedePayload(input: SedePayload): ValidationResult<SedePayload> {
  const errors: string[] = [];
  const name = (input.name || '').trim();
  if (!name) {
    errors.push('El nombre de la sede es obligatorio.');
  }
  if (input.unitType && input.unitType !== 'dre' && input.unitType !== 'ugel') {
    errors.push('El tipo de sede debe ser dre o ugel.');
  }
  return errors.length > 0 ? { ok: false, errors } : { ok: true, data: { ...input, name } };
}
