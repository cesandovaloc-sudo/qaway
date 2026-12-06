import { z } from 'zod';
import { validate, type ValidationResult } from './result';

export const clienteSchema = z.object({
  name: z.string().trim().min(1).max(160),
  contact: z.string().trim().min(1),
  status: z.enum(['activo', 'inactivo', 'prospecto']).optional(),
  ltv: z.number().nonnegative().optional(),
});

export type ClientePayload = z.infer<typeof clienteSchema>;

export function validateClientePayload(payload: unknown): ValidationResult {
  return validate(clienteSchema, payload);
}
