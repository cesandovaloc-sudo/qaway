import { z } from 'zod';
import { validate, type ValidationResult } from './result';

export const resumenFilterSchema = z.object({
  timeRange: z.enum(['hoy', '7d', '30d', '90d']),
  role: z.enum(['management', 'marketing', 'sales']).optional(),
});

export type ResumenFilterPayload = z.infer<typeof resumenFilterSchema>;

export function validateResumenFilter(payload: unknown): ValidationResult {
  return validate(resumenFilterSchema, payload);
}
