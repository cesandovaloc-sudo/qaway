# Cambios y validación — Fase 1: entrada, sesión y tenant

## Cambios aplicados

- `StudentLayout` espera `AuthContext.loading` y `TenantContext.loading` antes de montar el área autenticada.
- `Panel` incluye el tenant activo en las dependencias de sus cargas de matrículas, progreso, certificados y cursos publicados.
- `MyCourses` incluye el tenant activo en la carga de matrículas.
- No se modificó el diseño, la navegación visible ni los reproductores V1/V2.

## Razón estructural

Antes, el layout esperaba únicamente la sesión. El contenido autenticado podía montar mientras `TenantProvider` todavía resolvía la membresía activa. Ahora las pantallas se montan después de resolver ambos contextos.

## Validación ejecutada

- `npm run typecheck` — correcto.
- `npx tsc --noEmit -p src/pages/5-qaway-hub/3-academy/tsconfig.json` — correcto.
- `git diff --check` — correcto.
- No se ejecutó `npm run build`.

## Pendiente

- Prueba autenticada global y tenant.
- Prueba negativa Tenant A → Tenant B.
- Fase 2: catálogo, inscripción, pagos y checkout.
