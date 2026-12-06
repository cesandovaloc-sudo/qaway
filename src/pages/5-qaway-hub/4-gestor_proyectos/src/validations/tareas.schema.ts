import type { ValidationResult } from './cronograma.schema';

export interface TareaPayload {
  id?: string | undefined;
  title: string;
  owner?: string | undefined;
  due?: string | undefined;
  priority?: string | undefined;
  status?: string | undefined;
}

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function validateTareaPayload(input: TareaPayload): ValidationResult<TareaPayload> {
  const errors: string[] = [];
  const title = (input.title || '').trim();
  if (!title) {
    errors.push('El título de la tarea es obligatorio.');
  }
  if (input.due && input.due.trim() !== '' && !ISO_DATE_RE.test(input.due.trim())) {
    errors.push('La fecha límite debe tener formato YYYY-MM-DD.');
  }
  return errors.length > 0 ? { ok: false, errors } : { ok: true, data: { ...input, title } };
}
