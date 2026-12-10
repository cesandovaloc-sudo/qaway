# Fase 2 — Datos, consultas y reglas de acceso

**Fecha:** 2026-12-07
**Alcance:** capa de datos de Academy (`src/lib/services/*`) y pantallas que la consumen.
**Validación:** `npm run typecheck` dentro de `3-academy` — **verde (0 errores)**. No se ejecutó `npm run build`.
**No modificados:** `src/pages/student/Lesson.tsx` (V1), `src/layouts/LessonLayout.tsx`, `src/hooks/useVideoProgress.ts`, `src/lib/services/progress.ts`.
**DDL:** no se ejecutó ningún cambio en Supabase. Los índices y funciones quedan como borradores en `docs/3-Auditoria_rendimiento_video_y_reglas/sql/`.

---

## 1. Problema que se corrige

Las pantallas de estudiante encadenaban consultas que podían correr en paralelo:

| Pantalla | Antes | Coste |
|---|---|---|
| `LessonV2` | `getCourseProgress` esperaba a resolver lecciones y luego pedía progreso | 2 round-trips secuenciales |
| `Panel` | inscripciones → (progreso + certificados) | 2 oleadas secuenciales |
| `Certificates` | `Promise.all(certs, enrollments, cursos)` → progreso | 2 oleadas secuenciales |
| `CourseHub` | `getStudentResources` traía **todos** los recursos y filtraba en memoria | payload innecesario |
| `resolveUserCourseAccess` | inscripción y suscripción en serie | 2 round-trips secuenciales |

Además, varias pantallas repetían la misma consulta al navegar. No existía una
capa de cache compartida; `courses.ts` tenía un cache manual solo para el
listado por defecto.

## 2. Cache con deduplicación — `src/lib/services/queryCache.ts` (nuevo)

- `getQuery(key, loader, ttlMs)`:
  - devuelve el valor cacheado si está vigente,
  - si ya hay una petición en vuelo para la misma clave, **la reutiliza** (dedupe),
  - si no, ejecuta `loader` y guarda el resultado durante `ttlMs`.
- `invalidateQuery(prefix)` elimina claves por prefijo. Si había una petición en
  vuelo, incrementa la época de esa clave para que **no guarde un valor viejo**
  al resolverse.
- Los errores **no** se cachean.

## 3. Servicios actualizados

### `lessons.ts`
- `getCourseProgress` ahora corre lecciones y progreso con `Promise.all`.
  Antes el progreso se filtraba por los IDs de lección, lo que obligaba a
  esperar la primera consulta.
- Se extrajo `buildProgress(...)`, una única función de cálculo reutilizada por:
  - `getCourseProgress` (un curso),
  - `getCoursesProgressBatch` (varios cursos),
  - `getStudentProgressOverview` (**nuevo**, todos los cursos con lecciones
    publicadas).
- `getStudentProgressOverview` permite que Panel y Certificados pidan progreso
  **en paralelo** con las inscripciones, sin esperar a conocer los IDs de curso.
- Cache: `progress:course:*`, `progress:batch:*`, `progress:overview:*` con TTL
  de 20 s. Se invalidan al guardar progreso.

### `enrollments.ts`
- `getEnrollments` cacheado (`enrollments:{studentId}`, 60 s).
- `enrollStudent` invalida `enrollments:`, `progress` y `resources:`.
- `resolveUserCourseAccess` corre inscripción + suscripción con
  `Promise.allSettled`.
- Nuevo `accessType: 'unknown'`: si una comprobación falla, **no** se asume
  `none`. Los llamadores actuales solo leen `hasAccess`, así que el cambio es
  compatible.

### `commerceBridge.ts`
- `checkUserSubscriptionAccess` ahora **lanza** en fallo HTTP/red en vez de
  devolver `false` silenciosamente. Eso es lo que permite distinguir
  `none` de `unknown`. La limpieza de URL/anon key hardcodeadas sigue en Fase 3.

### `resources.ts`
- `getStudentResources` cacheado (`resources:student:{studentId}`, 60 s).
- Nuevo `getCourseStudentResources(studentId, courseId)`: verifica inscripción
  y consulta **solo** los recursos de ese curso.
- `getLessonResources` cacheado (`resources:lesson:{lessonId}`).
- `uploadResource` / `deleteResource` invalidan `resources:`.

### `certificates.ts`
- `getCertificates` cacheado (`certificates:{studentId}`, 60 s).
- `issueCertificate` invalida `certificates:`.

### `courses.ts`
- `getCourseBySlug` cacheado (`course:{slug}`, 60 s). Esto evita volver a traer
  todo el árbol curso → módulos → lecciones → recursos al cambiar de lección
  dentro de `LessonV2`.
- Crear/actualizar/borrar curso, módulo o lección invalida `course:`.

### `progressV2.ts`
- Tras un guardado exitoso de progreso invalida `progress`, para que Panel,
  CourseHub y Certificados reflejen el avance sin esperar al TTL.

## 4. Pantallas actualizadas

- **`CourseHub.tsx`**: usa `getCourseStudentResources(user.id, courseId)`; ya no
  trae todos los recursos del estudiante ni filtra en memoria.
- **`Certificates.tsx`**: certificados, inscripciones, cursos publicados y
  progreso global se piden en un único `Promise.all`.
- **`Panel.tsx`**: inscripciones, progreso global y certificados en un único
  `useData` con `Promise.all`. Se eliminó la dependencia secuencial
  `enrollments → progreso`. El progreso ya no depende del filtro de búsqueda.

## 5. SQL propuesto (NO ejecutado)

Carpeta `docs/3-Auditoria_rendimiento_video_y_reglas/sql/`:

1. `01-indices-acad.sql`
   - `idx_acad_resources_course`
   - `idx_acad_resources_lesson`
   - `idx_acad_lessons_module_status_order`
   - `idx_acad_modules_course_order`
2. `02-endurecer-check-user-course-access.sql`
   - `SET search_path = public, pg_temp`.
   - Restringe la ejecución y evita que se consulte el acceso de terceros.
   - **Requiere** que el cliente envíe el JWT del usuario; mientras
     `commerceBridge.ts` use la anon key, no debe aplicarse.
3. `03-rpc-acad-resolve-course-access.sql`
   - RPC única pendiente, basada en `auth.uid()`.
   - Hoy **no existe** en Central; el cliente usa la alternativa paralela
     aprobada. Se deja lista para cuando se apruebe la migración.

## 6. Resultado

```text
> qaway-academy@0.0.0 typecheck
> tsc --noEmit
(0 errores)
```

## 7. Deuda registrada

- El TTL de progreso (20 s) es deliberadamente corto. La invalidación explícita
  cubre el flujo V2; si en el futuro otro camino escribe `acad_progress` sin
  invalidar, habrá como máximo 20 s de desfase.
- `getCourseBySlug` cachea 60 s. Las pantallas de autoría invalidan al guardar,
  pero un cambio hecho desde otra pestaña puede tardar hasta 60 s en verse.
- Las URLs firmadas de recursos caducan a la hora; el cache de 60 s queda muy
  por debajo de ese límite.
- Sigue pendiente aplicar los índices y el RPC de acceso mediante una migración
  revisada. Este pase **no ejecutó DDL**.
- El cache vive en memoria por pestaña; no se comparte entre pestañas ni
  sobrevive a recargas.
