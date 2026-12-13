# 6. Cambios y validación tenant: estudiantes, docentes y cursos

**Estado:** [EJECUTADO Y VALIDADO] 2026-12-13. Resultado Supabase Central: `Success. No rows returned`.

## Archivos tocados

- `src/pages/admin/Students.tsx`: listado restringido a membresías activas del tenant seleccionado, sin listado global; cambio de rol sobre `tenant_memberships`; acción `Asignar curso`.
- `src/pages/admin/Teachers.tsx`: docentes/editores derivados de `tenant_memberships` y usuarios del tenant, con cursos agregados de forma secundaria; alerta explícita para `belongs_to_other_tenant`.
- `src/pages/admin/Courses.tsx`: filtro explícito `tenant_id = tenantId` o `tenant_id IS NULL` en vista Global.
- `src/pages/admin/CourseNew.tsx`: creación asociada al `tenantId` activo.
- `src/lib/services/enrollments.ts`: cliente para `acad_admin_enroll_student`.
- `docs/.../sql/acad_admin_enroll_student_draft.sql`: registro del SQL ejecutado y validado.
- `supabase/migrations/20261213140000_acad_admin_enroll_student.sql`: migración acreditada.

## SQL: borrador frente a ejecución

El borrador valida:

1. curso existente;
2. autorización mediante `acad_is_tenant_manager`;
3. pertenencia activa del estudiante al mismo tenant;
4. inserción/reactivación idempotente en `acad_enrollments`.

**Ejecución acreditada:** `Success. No rows returned`. La función quedó registrada también como migración versionada.

## Validaciones ejecutadas

- `npm run typecheck` ✅
- `npx tsc --noEmit -p src/pages/5-qaway-hub/3-academy/tsconfig.json` ✅
- `git diff --check` ✅
- `git status` y diff completo revisados antes del commit final.
- Navegador real autenticado:
  - `/academy/app/admin`: shell visible con `Apps`, `Qaway Lab (Global)` y `Admin plataforma`; consola sin errores.
  - `/academy/app/panel/configuracion`: contenido visible, shell y encabezado de configuración; consola sin errores.
  - `/academy/app/admin/cursos`: shell, tabla de cursos y controles visibles; consola sin errores.
  - `/academy/app/admin/alumnos`: tabla, filtro de roles y columna `Curso`/`Asignar curso` visibles; la sesión actual no mostró miembros, por lo que no se pudo ejecutar el click con un estudiante real.
  - `/academy/app/admin/docentes`: tabla y botón `+ Nuevo Docente` visibles; sin docentes renderizados en la sesión actual, por lo que no se pudo provocar `belongs_to_other_tenant`.
  - `/academy/app/admin/categorias`: encabezado y contenido de categorías visibles; consola sin errores.
  - `/academy/app/admin/permisos`: matriz de roles/permisos visible; consola sin errores.

## Límites de evidencia

La sesión disponible es de administrador de plataforma y no constituye una prueba negativa Tenant A/Tenant B. No se pudo acreditar con datos visibles el cambio Tenant A/Tenant B, creación de curso por tenant, ni el aislamiento negativo. Tampoco se pudo ejecutar con datos reales el RPC desde la UI, aunque su definición fue ejecutada en Supabase Central y registrada como migración.

La validación de `LessonV2`, guardado/flush de progreso, quiz, finalización, certificados, verificación pública y carrito `qaway-cart-v1` no se declara completada: no hubo una inscripción/curso/lección/código de certificado de prueba disponible en la sesión. El buscador estático no encontró un `<iframe>` JSX de recursos, pero sí encontró integración técnica de YouTube IFrame API y un visor de certificado que menciona iframe; eso no se acredita como cumplimiento funcional de la restricción hasta una prueba concreta de esas pantallas.
