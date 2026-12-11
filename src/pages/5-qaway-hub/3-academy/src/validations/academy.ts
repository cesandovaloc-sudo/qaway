import { z } from 'zod'

export const courseInputSchema = z.object({
  title: z.string().trim().min(1).max(180),
  slug: z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  description: z.string().max(10000).optional().nullable(),
  short_description: z.string().max(500).optional().nullable(),
  category: z.string().max(120).optional().nullable(),
  level: z.string().max(80).optional().nullable(),
  price: z.coerce.number().min(0).optional().nullable(),
  tenant_id: z.string().uuid().nullable().optional(),
})

export const paymentInputSchema = z.object({
  student_id: z.string().uuid(),
  course_id: z.string().uuid(),
  provider: z.string().max(80).optional().nullable(),
  provider_id: z.string().max(180).optional().nullable(),
  notes: z.string().max(2000).optional().nullable(),
})

export const academyProfileInputSchema = z.object({
  full_name: z.string().trim().min(1).max(180),
  email: z.string().email().max(320),
  bio: z.string().max(5000).optional().nullable(),
  avatar_url: z.string().url().max(2000).optional().nullable(),
})

export type CourseInput = z.infer<typeof courseInputSchema>
export type PaymentInput = z.infer<typeof paymentInputSchema>
export type AcademyProfileInput = z.infer<typeof academyProfileInputSchema>
