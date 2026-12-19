# Cierre: Acceso de vista previa gratuita (`free_preview_lessons`)

- **Fecha:** 2026-12-19
- **Proyecto Supabase:** `qrusdsqgygfolxfrafyd`
- **Alcance:** BD compartida (RPC `public.acad_is_free_preview_lesson`) + App `3-academy` (`enrollments.ts`, `LessonV2.tsx`)
- **Estado de migración:** **[EJECUTADO Y VALIDADO]**

## 1. Diagnóstico

`public.acad_resolve_course_access(p_course_id uuid)` únicamente validaba:
1. `is_free = true`
2. Inscripción activa/completada en `acad_enrollments`
3. Suscripción comercial vía `public.check_user_course_access(v_uid, p_course_id)`

No contemplaba `acad_courses.free_preview_lessons`. Por ello, un usuario no inscrito (o visitante) que hacía clic en una lección marcada como *"Vista previa gratis"* en `CourseDetail.tsx` era bloqueado en `LessonV2.tsx` con `accessDenied = true`.

## 2. Solución aplicada

- **Firma anterior (intacta):** `public.acad_resolve_course_access(p_course_id uuid)` → `TABLE(has_access boolean, access_type text)` (permisos intactos: `authenticated`, `postgres`, `service_role`). No se añadió sobrecarga para evitar ambigüedad en PostgREST (`PGRST203`) ni romper clientes existentes.
- **Nueva función helper:** `public.acad_is_free_preview_lesson(p_course_id uuid, p_lesson_id uuid)` → `boolean`.
  - `STABLE SECURITY DEFINER`, `SET search_path TO 'public', 'pg_temp'`.
  - Solo permite cursos con `status = 'published'`, `coalesce(free_preview_lessons, 0) > 0` y aislamiento multi-tenant (`tenant_id IS NULL` o `auth.uid() IS NOT NULL AND acad_user_in_tenant(tenant_id)`).
  - Ordena las lecciones `status = 'published'` con el mismo árbol raíz/submódulo que `flattenLessonsFromTree` en `courses.ts` (usando `acad_modules.parent_id`, `acad_modules.sort_order` y `acad_lessons.sort_order`, desempate por `id`).
  - Permisos: `REVOKE ALL FROM PUBLIC`, `GRANT EXECUTE TO anon, authenticated, service_role`.
- **Migración versionada:** `supabase/migrations/20261219010000_acad_free_preview_access.sql` — **[EJECUTADO Y VALIDADO]** el 2026-12-19 vía `execute_sql`.

### Cambios en frontend (`3-academy`)
1. `src/pages/5-qaway-hub/3-academy/src/lib/services/enrollments.ts`:
   - `UserAccessType` incorpora `'preview'`.
   - `resolveUserCourseAccess(studentId, course, lessonId?)` consulta `acad_is_free_preview_lesson` solo cuando el usuario no tiene acceso por curso gratuito, inscripción ni suscripción (incluido usuario no autenticado) y se proporciona `lessonId`.
2. `src/pages/5-qaway-hub/3-academy/src/pages/student/LessonV2.tsx`:
   - Resuelve primero `modules`, `flat` y `targetLessonId` (`flat[targetIdx]?.id`) antes de llamar `resolveUserCourseAccess(user?.id, courseData, targetLessonId)`.

## 3. Validación (solo lectura + typecheck)

### Pruebas SQL en `qrusdsqgygfolxfrafyd`
| Curso (`slug`) | `free_preview_lessons` | Lección (`rn`) | `lesson_id` | `is_preview_allowed` |
| --- | ---: | ---: | --- | --- |
| `arquitectura-de-microservicios` | 1 | 1 | `b0000801-0000-0000-0000-000000000001` | `true` |
| `arquitectura-de-microservicios` | 1 | 2..8 | `b0000802...` a `b0000808...` | `false` |
| `backend-con-nodejs` | 1 | 1 | `b0000501-0000-0000-0000-000000000001` | `true` |
| `backend-con-nodejs` | 1 | 2..4 | `b0000502...` a `b0000504...` | `false` |
| `diseno-ux-ui-profesional` | 2 | 1 | `b0000401-0000-0000-0000-000000000001` | `true` |
| `diseno-ux-ui-profesional` | 2 | 2 | `b0000402-0000-0000-0000-000000000001` | `true` |
| `diseno-ux-ui-profesional` | 2 | 3..8 | `b0000403...` a `b0000408...` | `false` |

### Permisos verificados (`information_schema.role_routine_grants`)
- `acad_resolve_course_access`: `authenticated`, `postgres`, `service_role` (`EXECUTE`).
- `acad_is_free_preview_lesson`: `anon`, `authenticated`, `postgres`, `service_role` (`EXECUTE`).

### Typecheck
- `npx tsc --noEmit` en `src/pages/5-qaway-hub/3-academy` → **exit code 0**.
