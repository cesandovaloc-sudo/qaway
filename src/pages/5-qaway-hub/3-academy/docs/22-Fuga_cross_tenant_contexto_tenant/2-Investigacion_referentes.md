# 2 · Investigación de referentes — fix estructural cross-tenant

**Fecha:** 2026-12-18

## 1. Referentes consultados

- OWASP Multi-Tenant Security Cheat Sheet: aislamiento por tenant, fail-closed por defecto, no confiar en el cliente para el scope.
- TanStack Query: opción `enabled` para no ejecutar consultas hasta que el contexto esté listo; cancelación de consultas obsoletas.
- React: limpieza de efectos (cancelled flag) para evitar actualizaciones de estado tras desmontaje.
- Vitest in-source testing: pruebas de invariantes de fuente.

## 2. Solución estructural (no parche)

1. `useData`: añadir cancelación por `requestId` y opción `enabled`. Una respuesta con `requestId` distinto al último se descarta.
2. `AdminLayout`: esperar también `useTenant().loading` antes de renderizar hijos, garantizando tenant resuelto.
3. `teacher/Courses`: fail-closed en `loadTeacherCourses` (sin tenant y no platform admin → `[]`) y gate `enabled` en `useData`.

## 3. Lo que NO se hace

- No se suben timeouts ni se oculta lentitud con sessionStorage.
- No se añaden fallbacks que muestren globales cuando el tenant no está resuelto.
- No se cambia RLS ni se crea migración.