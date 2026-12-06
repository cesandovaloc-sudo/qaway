import type { ValidationResult } from './cronograma.schema';

export interface AgendaItemPayload {
  id: string;
  name: string;
  start?: string | undefined;
  end?: string | undefined;
  status?: string | undefined;
}

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function validateAgendaItem(input: AgendaItemPayload): ValidationResult<AgendaItemPayload> {
  const errors: string[] = [];
  const name = (input.name || '').trim();
  if (!input.id || !input.id.trim()) {
    errors.push('El identificador del evento de agenda es obligatorio.');
  }
  if (!name) {
    errors.push('El título de la reunión o actividad es obligatorio.');
  }
  if (input.start && !ISO_DATE_RE.test(input.start)) {
    errors.push('La fecha de inicio de agenda debe tener formato YYYY-MM-DD.');
  }
  if (input.end && !ISO_DATE_RE.test(input.end)) {
    errors.push('La fecha de fin de agenda debe tener formato YYYY-MM-DD.');
  }
  if (input.start && input.end && ISO_DATE_RE.test(input.start) && ISO_DATE_RE.test(input.end) && input.start > input.end) {
    errors.push('La fecha de inicio de agenda no puede ser posterior a la fecha de fin.');
  }
  return errors.length > 0 ? { ok: false, errors } : { ok: true, data: { ...input, name } };
}
