import { z } from 'zod';
import { validate, type ValidationResult } from './result';

export const configuracionSchema = z.object({
  companyName: z.string().trim().min(1).max(160),
  currency: z.enum(['PEN', 'USD', 'EUR']),
  timezone: z.string().trim().min(1),
  role: z.enum(['management', 'marketing', 'sales']).optional(),
});

export type ConfiguracionPayload = z.infer<typeof configuracionSchema>;

export function validateConfiguracionPayload(payload: unknown): ValidationResult {
  return validate(configuracionSchema, payload);
}
