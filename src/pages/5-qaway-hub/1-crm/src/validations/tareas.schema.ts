import { z } from 'zod';
import { validate, type ValidationResult } from './result';

export const tareaSchema = z.object({
  title: z.string().trim().min(1).max(160),
  dueDate: z.string().trim().min(1),
  status: z.enum(['pendiente', 'en_proceso', 'completada']).optional(),
  priority: z.enum(['low', 'medium', 'high']).optional(),
});

export type TareaPayload = z.infer<typeof tareaSchema>;

export function validateTareaPayload(payload: unknown): ValidationResult {
  return validate(tareaSchema, payload);
}
