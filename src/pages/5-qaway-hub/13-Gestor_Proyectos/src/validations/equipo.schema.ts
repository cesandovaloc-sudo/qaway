import type { ValidationResult } from './cronograma.schema';

export interface IntegrantePayload {
  id: string;
  nombreCompleto: string;
  email?: string | undefined;
  sedeId: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateIntegrantePayload(input: IntegrantePayload): ValidationResult<IntegrantePayload> {
  const errors: string[] = [];
  const nombreCompleto = (input.nombreCompleto || '').trim();
  if (!input.id || !input.id.trim()) {
    errors.push('El identificador del integrante es obligatorio.');
  }
  if (!nombreCompleto) {
    errors.push('El nombre completo del integrante es obligatorio.');
  }
  if (!input.sedeId || !input.sedeId.trim()) {
    errors.push('La sede asignada es obligatoria.');
  }
  if (input.email && input.email.trim() !== '' && !EMAIL_RE.test(input.email.trim())) {
    errors.push('El correo electrónico no tiene un formato válido.');
  }

  return errors.length > 0
    ? { ok: false, errors }
    : { ok: true, data: { ...input, nombreCompleto } };
}
