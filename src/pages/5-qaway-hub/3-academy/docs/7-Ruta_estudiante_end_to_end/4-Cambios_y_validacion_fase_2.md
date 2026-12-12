# Cambios y validación — Fase 2: catálogo, inscripción, pagos y checkout

## Cambios aplicados

- Las agregaciones `getFeaturedCourses`, `getPopularCourses`, `getNewCourses` y `getTopRatedCourses` ahora aplican el mismo scope que el catálogo: tenant activo para catálogo empresarial y `tenant_id IS NULL` para catálogo global.
- La consulta de matrículas usada por cursos populares también queda limitada al scope correspondiente.
- El carrito comercial ya no recibe ni persiste `student_id` desde el navegador. La identidad del comprador debe resolverse desde la sesión y el pedido/checkout server-side.
- El CTA existente de `CourseDetail` conserva su flujo: usuario no autenticado → login; curso gratuito → RPC de inscripción; curso comercial → carrito central.

## Controles preservados

- `enrollStudent` continúa usando `acad_enroll_after_payment`, que deriva el usuario desde `auth.uid()`.
- `resolveUserCourseAccess` continúa usando la RPC server-side antes del fallback.
- El precio se resuelve desde el producto comercial cuando existe; el fallback usa únicamente el precio publicado del curso cargado por scope.
- No se modificaron layouts, botones, rutas ni estilos.

## Validación pendiente de ejecutar

- `npm run typecheck`.
- `npx tsc --noEmit -p src/pages/5-qaway-hub/3-academy/tsconfig.json`.
- `git diff --check`.
- Prueba funcional con curso global y curso Tenant A.
- Prueba negativa de lectura Tenant A/Tenant B.
- Confirmar en el checkout central que el usuario se obtiene de la sesión y no del metadata del carrito.
