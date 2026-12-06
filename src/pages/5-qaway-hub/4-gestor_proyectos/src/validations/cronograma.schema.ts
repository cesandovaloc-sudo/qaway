export type ValidationResult<T> =
  | { ok: true; data: T }
  | { ok: false; errors: string[] };

export interface CronogramaItemPayload {
  id: string;
  name: string;
  start?: string | undefined;
  end?: string | undefined;
  progress?: number | undefined;
  status?: string | undefined;
}

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function validateCronogramaItem(input: CronogramaItemPayload): ValidationResult<CronogramaItemPayload> {
  const errors: string[] = [];
  const name = (input.name || '').trim();
  if (!input.id || !input.id.trim()) {
    errors.push('El identificador del elemento es obligatorio.');
  }
  if (!name) {
    errors.push('El nombre del elemento no puede estar vacío.');
  }
  if (input.start && !ISO_DATE_RE.test(input.start)) {
    errors.push('La fecha de inicio debe tener formato YYYY-MM-DD.');
  }
  if (input.end && !ISO_DATE_RE.test(input.end)) {
    errors.push('La fecha de fin debe tener formato YYYY-MM-DD.');
  }
  if (input.start && input.end && ISO_DATE_RE.test(input.start) && ISO_DATE_RE.test(input.end) && input.start > input.end) {
    errors.push('La fecha de inicio no puede ser posterior a la fecha de fin.');
  }
  if (typeof input.progress === 'number' && (Number.isNaN(input.progress) || input.progress < 0 || input.progress > 100)) {
    errors.push('El avance debe estar entre 0 y 100.');
  }

  return errors.length > 0 ? { ok: false, errors } : { ok: true, data: { ...input, name } };
}
