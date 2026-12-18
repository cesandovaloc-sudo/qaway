# 4 · Cambios y validación — fix cross-tenant por contexto de tenant

**Fecha:** 2026-12-18

## 1. Cambios aplicados

- `src/hooks/useData.ts`: añadida cancelación por `requestId` (respuestas obsoletas se descartan) y opción `enabled` (4º parámetro) para no ejecutar la consulta hasta que el contexto esté listo.
- `src/layouts/AdminLayout.tsx`: ahora espera también `useTenant().loading`; los hijos no se montan con tenant sin resolver.
- `src/pages/teacher/Courses.tsx`: `loadTeacherCourses` es fail-closed (sin tenant y no platform admin → `[]`); `useData` usa `enabled: !!user && tenantResolved`.

## 2. Tests

- `src/tests/crossTenantContext.test.ts`: invariantes de fuente + carrera determinista.

## 3. Validación

- Typecheck Academy: `npx tsc --noEmit -p "src/pages/5-qaway-hub/3-academy/tsconfig.json"` → exit 0.
- Vitest: `npx vitest run .../crossTenantContext.test.ts` → 6 tests passed.
- `git diff --check`: exit 0 (solo warnings LF/CRLF).

## 4. Nota de negocio

Catálogo público/estudiante de un tenant muestra solo sus cursos (decisión 2026-12-18). Los cursos globales de Qaway Lab no se mezclan.