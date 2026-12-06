import { z } from 'zod';
import { validate, type ValidationResult } from './result';

export const pipelineSchema = z.object({
  leadId: z.string().trim().min(1),
  stage: z.enum(['new', 'contactado', 'propuesta', 'negociacion', 'ganado', 'perdido']),
  position: z.number().int().nonnegative().optional(),
});

export type PipelinePayload = z.infer<typeof pipelineSchema>;

export function validatePipelinePayload(payload: unknown): ValidationResult {
  return validate(pipelineSchema, payload);
}
