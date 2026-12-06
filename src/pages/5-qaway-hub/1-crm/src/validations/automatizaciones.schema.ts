import { z } from 'zod';
import { validate, type ValidationResult } from './result';

export const automatizacionSchema = z.object({
  name: z.string().trim().min(1).max(160),
  trigger: z.enum(['mensaje', 'etiqueta', 'horario', 'webhook']),
  enabled: z.boolean(),
});

export type AutomatizacionPayload = z.infer<typeof automatizacionSchema>;

export function validateAutomatizacionPayload(payload: unknown): ValidationResult {
  return validate(automatizacionSchema, payload);
}
