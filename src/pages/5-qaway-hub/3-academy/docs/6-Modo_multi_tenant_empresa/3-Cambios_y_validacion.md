# 3. Cambios y validación — Academy Multi-Tenant

**Fecha:** 2026-12-11  
**Proyecto Supabase:** `qrusdsqgygfolxfrafyd`  
**Alcance:** BD compartida + módulo Academy.

## Cambios aplicados

### Base de datos compartida

- Se registró `academia` en `public.app_catalog` de forma idempotente.
- Se agregó `tenant_id` nullable con FK a `public.tenants` en `acad_categories`, `acad_payments` y `acad_certificates`.
- Se crearon índices tenant-aware para categorías, cursos, matrículas, pagos y certificados.
- Se crearon funciones seguras `acad_user_in_tenant`, `acad_is_tenant_manager`, `acad_can_read_course`, `acad_can_manage_course` y `acad_effective_role`.
- `acad_enroll_after_payment` deriva `tenant_id` desde el curso y verifica que el pago aprobado pertenezca al mismo tenant.
- `acad_payments_guard` deriva `tenant_id` desde el curso y conserva la protección heredada de importe, moneda, estado y usuario.
- Las políticas públicas impiden que `anon` vea cursos, categorías, módulos o lecciones privadas.
- Matrículas, pagos y certificados quedan restringidos al tenant correspondiente o al administrador de plataforma.

### Academy frontend

- Se añadió `TenantContext`, integrado después de `AuthProvider`.
- Se expone `isPlatformAdmin` separado del perfil Academy.
- Se añadió `qaway:tenant-changed` al selector de tenant y limpieza de cache al cambiar.
- El catálogo público fuerza `tenant_id IS NULL`; el catálogo de empresa filtra por tenant.
- Se añadieron tipos `tenant_id` y schemas Zod para cursos, pagos y perfiles.

## Migraciones registradas

- `[EJECUTADO Y VALIDADO]` `supabase/migrations/20261211150000_academy_multitenant_schema_helpers.sql`
- `[EJECUTADO Y VALIDADO]` `supabase/migrations/20261211150100_academy_multitenant_rls.sql`

Los SQL originales permanecen en `docs/6-Modo_multi_tenant_empresa/sql/` como trazabilidad del borrador.

## Limpieza operativa

Se ejecutó la limpieza de los 6 registros temporales de `acad_progress` y 2 certificados de prueba de `s.admin@qawaylab.com`. La operación terminó correctamente.

## Validación

- `npm run typecheck`: **OK**.
- `npx tsc --noEmit -p src/pages/5-qaway-hub/3-academy/tsconfig.json`: **OK**.
- `npm run build`: no ejecutado, conforme a las reglas del módulo.

## Límites conocidos

- Se mantiene `slug` globalmente único para no romper consumidores V1.
- Las consultas de dashboard, pagos y certificados requieren continuar adoptando `tenantCacheKey` uniformemente en la siguiente iteración de Fase 2.

## Invariantes preservadas

- No se modificaron `Lesson.tsx`, `LessonLayout.tsx`, `useVideoProgress.ts` ni `progress.ts`.
- No se debilitó `acad_profiles_guard` ni `acad_can_access_course_material`.
