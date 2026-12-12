# Plan de acción — Ruta end-to-end del estudiante

## Orden de ejecución

### Fase 1 — Entrada, sesión y tenant

- Revisar `AcademyProviders`, `AuthContext`, `TenantContext`, `StudentLayout` y `useAuthGuard`.
- Confirmar orden de resolución: sesión → perfil/membresía → tenant → consultas de estudiante.
- Confirmar redirecciones Hub y standalone, incluido `redirect` con query string.
- Cerrar guardas de rol y estados de carga sin crear nuevas pantallas.

### Fase 2 — Catálogo, inscripción y pagos

- Revisar cada CTA de `Courses`, `CourseDetail`, `ExploreCourses`, `CourseHub` y `Checkout`.
- Confirmar que cursos globales usan `tenant_id IS NULL` y cursos empresariales usan el tenant activo.
- Confirmar que `enrollStudent` y pagos no aceptan tenant/student manipulados.
- Validar retorno post-checkout y actualización de matrículas/cache.

### Fase 3 — Cursos, lecciones y progreso

- Auditar `MyCourses`, `CourseHub`, `LessonV2`, `LessonLayout` y navegación siguiente/anterior.
- Verificar acceso a cada lección por matrícula, curso gratuito o suscripción.
- Confirmar recursos, quizzes, notas, transcript y progreso dentro del tenant y del curso autorizado.
- Consolidar V2 como reproductor único y documentar la eliminación de V1/ruta cuando V2 quede validado.

### Fase 4 — Rutas, recursos, compras y configuración

- Revisar persistencia real de `LearningPaths` y el botón de favoritos de `CourseHub`.
- Auditar `Resources` y Storage signed URLs.
- Auditar `Purchases` y derivación tenant desde el curso/pago.
- Auditar `Settings`, avatar, perfil y restricciones por `auth.uid()`.

### Fase 5 — Finalización y certificado

- Trazar la condición exacta que cambia la matrícula a `completed`.
- Trazar la emisión del certificado y comprobar idempotencia.
- Verificar que `Certificates` no fabrique certificados ausentes ni mezcle tenants.
- Probar descarga, compartir, LinkedIn y código público.
- Probar `VerifyCertificate` con código válido, inválido, de otro tenant y manipulado.

### Fase 6 — Validación real y cierre

- Ejecutar revisión completa de botones/enlaces con grep y lectura de source.
- Ejecutar pruebas negativas autenticadas entre Tenant A y Tenant B.
- Capturar evidencia de consultas relevantes y errores reales.
- Ejecutar `npm run typecheck`, `npx tsc --noEmit -p src/pages/5-qaway-hub/3-academy/tsconfig.json` y `git diff --check`.
- Actualizar este documento con resultados y la bitácora general.

## Restricciones de implementación

- No rediseñar ni crear componentes visuales innecesarios.
- Reutilizar botones, layouts, estados y estilos existentes.
- V1 es deuda temporal de transición: no agregar features ni nuevas dependencias; se eliminará al cerrar la validación funcional de V2.
- No aplicar migraciones SQL sin inspección previa y documentación de la propuesta.
- No ejecutar `npm run build`.
- No usar reset, revert, checkout destructivo, clean ni push.
