import { z } from 'zod';
import { validate, type ValidationResult } from './result';

export const campaignSchema = z.object({
  name: z.string().trim().min(1).max(160),
  status: z.enum(['Activa', 'Pausada', 'Borrador']).optional(),
  budget: z.number().nonnegative().optional(),
  channel: z.enum(['meta_ads', 'google_ads', 'organico']).optional(),
});

export type CampaignPayload = z.infer<typeof campaignSchema>;

export function validateCampaignPayload(payload: unknown): ValidationResult {
  return validate(campaignSchema, payload);
}
