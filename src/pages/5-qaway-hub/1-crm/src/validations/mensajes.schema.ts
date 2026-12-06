import { z } from 'zod';
import { validate, type ValidationResult } from './result';

export const mensajeSchema = z.object({
  to: z.string().trim().regex(/^\+?[\d\s-]{6,20}$/),
  type: z.enum(['text', 'template', 'image', 'document', 'interactive']),
  text: z.string().trim().min(1).max(4096).optional(),
  templateName: z.string().trim().min(1).optional(),
});

export type MensajePayload = z.infer<typeof mensajeSchema>;

export function validateMensajePayload(payload: unknown): ValidationResult {
  return validate(mensajeSchema, payload);
}
