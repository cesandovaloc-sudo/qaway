import type { ValidationResult } from './cronograma.schema';

export interface ConfiguracionCronogramaPayload {
  modoSincronizacionCronograma: 'manual' | 'auto';
  frecuenciaCorte?: string | undefined;
}

export function validateConfiguracionCronograma(
  input: ConfiguracionCronogramaPayload,
): ValidationResult<ConfiguracionCronogramaPayload> {
  const errors: string[] = [];
  if (input.modoSincronizacionCronograma !== 'manual' && input.modoSincronizacionCronograma !== 'auto') {
    errors.push('El modo de sincronización debe ser manual o auto.');
  }
  return errors.length > 0 ? { ok: false, errors } : { ok: true, data: input };
}
