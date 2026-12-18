# 3 · Plan técnico — fix cross-tenant por contexto de tenant

**Fecha:** 2026-12-18

## 1. Archivos a modificar

- `src/hooks/useData.ts`: cancelación por `requestId` + opción `enabled`.
- `src/layouts/AdminLayout.tsx`: esperar `useTenant().loading`.
- `src/pages/teacher/Courses.tsx`: fail-closed en `loadTeacherCourses` + gate `enabled`.

## 2. Tests

- `src/tests/crossTenantContext.test.ts`: invariantes de fuente (source-invariant) + carrera determinista de `useData` (requestId descarta respuesta obsoleta).

## 3. Validación

- `npx tsc --noEmit -p "src/pages/5-qaway-hub/3-academy/tsconfig.json"`.
- `npx vitest run` (suite raíz, filtrando el nuevo test).
- `git diff --check`.