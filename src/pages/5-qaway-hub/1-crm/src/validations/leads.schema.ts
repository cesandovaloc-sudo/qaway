import { z } from 'zod';
import { validate, type ValidationResult } from './result';

export const leadSchema = z.object({
  name: z.string().trim().min(1).max(120),
  whatsapp: z.string().trim().regex(/^\+?[\d\s-]{6,20}$/),
  email: z.email().optional(),
  status: z
    .enum(['new', 'contactado', 'propuesta', 'negociacion', 'ganado', 'perdido'])
    .optional(),
  priority: z.enum(['low', 'medium', 'high']).optional(),
  budget: z.number().nonnegative().optional(),
});

export type LeadPayload = z.infer<typeof leadSchema>;

export function validateLeadPayload(payload: unknown): ValidationResult {
  return validate(leadSchema, payload);
}
