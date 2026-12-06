import type { ValidationResult } from './cronograma.schema';

export interface ReporteSedePayload {
  id: string;
  name: string;
  progress?: number | undefined;
  status?: string | undefined;
}

export function validateReporteSedePayload(input: ReporteSedePayload): ValidationResult<ReporteSedePayload> {
  const errors: string[] = [];
  const name = (input.name || '').trim();
  if (!input.id || !input.id.trim()) {
    errors.push('El identificador de la sede reportada es obligatorio.');
  }
  if (!name) {
    errors.push('El nombre de la sede reportada es obligatorio.');
  }
  if (typeof input.progress === 'number' && (Number.isNaN(input.progress) || input.progress < 0 || input.progress > 100)) {
    errors.push('El porcentaje de avance del reporte debe estar entre 0 y 100.');
  }
  return errors.length > 0 ? { ok: false, errors } : { ok: true, data: { ...input, name } };
}
