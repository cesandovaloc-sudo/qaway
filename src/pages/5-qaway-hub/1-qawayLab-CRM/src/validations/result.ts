import type { ZodType } from 'zod';

export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

export function validate<TSchema extends ZodType>(
  schema: TSchema,
  payload: unknown,
): ValidationResult {
  const parsed = schema.safeParse(payload);
  if (parsed.success) return { valid: true, errors: [] };
  return {
    valid: false,
    errors: parsed.error.issues.map(
      (issue) => `${issue.path.join('.') || 'payload'}: ${issue.message}`,
    ),
  };
}
