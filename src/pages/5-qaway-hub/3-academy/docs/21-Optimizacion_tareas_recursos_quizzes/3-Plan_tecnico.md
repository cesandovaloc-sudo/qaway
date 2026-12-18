# 3 · Plan técnico y reglas de UI

**Fecha:** 2026-12-18

## 1. Restricciones respetadas

- Sin DDL: se usan solo columnas y tablas existentes (`acad_quizzes`, `acad_quiz_questions`, `acad_quiz_attempts`, `acad_tasks`, `acad_submissions`, `acad_resources`, `acad_progress` vía RPC).
- Sin nuevas dependencias.
- Sin tocar `academy.css` en esta ronda: todos los componentes usan clases existentes de `src/shared/styles/academy.css` y tokens de Tailwind mapeados dentro de `.academy-app-root`.
- Sin `iframe` nuevos, sin selectores globales, sin `npm run build` (regla de `AGENTS.md`).
- Sin commit ni push.

## 2. Clases y tokens reutilizados

| Uso | Clases existentes |
|---|---|
| Fichas de sección docente | `acad-section-card`, `acad-section-header acad-section-header--quiz`, `acad-section-toggle`, `acad-section-chevron`, `acad-section-actions`, `acad-section-item`, `is-open` |
| Títulos y metadatos | `card-title`, `card-subtitle`, `content-meta`, `content-list-item`, `acad-item-title`, `acad-item-desc-preview` |
| Botones | `btn-primary`, `btn-secondary`, `btn-ghost`, `btn-sm` |
| Estados | `badge`, `badge-primary`, `badge-success`, `badge-warning`, `badge-danger` |
| Formularios | `input-field`, `label-field`, `acad-desc-textarea`, `acad-file-input` |
| Superficies | `card`, `card-soft` |

No se agregaron colores hexadecimales nuevos (`#19283b` existente se reemplazó en los archivos tocados por `text-surface-900`/`card-title` cuando aplicaba).

## 3. Cambios por dominio

### Quizzes

- `src/lib/services/quizzes.ts`: sin cambios de contrato; se reutilizan `getStudentAttempts`, `updateQuestion`, `updateQuiz`.
- `src/components/student/QuizPlayer.tsx`: reescritura con fases `overview → taking → results`; conteo real de intentos; límite aplicado; envío solo con todas las preguntas respondidas; al aprobar marca la lección completa con `updateLessonProgressV2`; callback `onPassed`; revisión con explicación; accesibilidad de puntos de navegación.
- `src/components/teacher/QuizEditor.tsx`: edición de pregunta con `updateQuestion`; componente `QuizSettingsForm` con título, porcentaje 0–100 e intentos ≥ 0 validados y guardado explícito; copia aclaratoria sobre el porcentaje; creación/eliminación conservadas.
- `src/pages/student/LessonV2.tsx`: pasa `onPassed={refreshProgress}` al quiz.

### Tareas

- `src/lib/services/tasks.ts`: tipo `SubmissionStatus` y `normalizeSubmissionStatus` (mapea `reviewed`/`needs_revision` → `needs_changes`; `returned` → `rejected`).
- `src/components/student/TaskSubmitter.tsx`: badges con clases `badge-*`, estados normalizados, reenvío habilitado para `needs_changes` y `rejected`, validación de URL `http(s)`, plazo `due_days`, fecha de envío, `grade` como texto, uso de `card-soft`, `card-title`, `content-meta`.
- `src/components/teacher/TaskEditor.tsx`: campo "Plazo en días (opcional)" con validación entera ≥ 0; se envía como `due_days` al crear/editar; visible en la lista.
- `src/pages/teacher/TaskReview.tsx`: filtros, conteos, badges y escritura alineados a `pending | needs_changes | approved | rejected`; valores legados se normalizan al leer.
- `src/pages/teacher/Dashboard.tsx`: conteo de entregas revisadas incluye los estados canónicos y legados.

### Recursos

- `src/lib/services/resources.ts`: `createLinkResource` para enlaces `http(s)` sin archivo; invalida caché `resources:`.
- `src/pages/teacher/CourseManage.tsx`: formulario de recurso con rama `Enlace` (campo URL) y rama archivo; icono `ExternalLink` y tooltip "Abrir enlace" en ambas listas.
- `src/pages/student/Resources.tsx`: `PREVIEWABLE_TYPES = ['PDF']`; enlaces sin `download` y con texto "Abrir enlace".
- `src/pages/student/LessonV2.tsx`: `PREVIEWABLE_TYPES = ['PDF']`; icono/tooltip de enlace en el panel lateral.
- `src/components/student/ResourcePreview.tsx`: acciones y encabezado distinguen enlace de archivo.

## 4. Criterios de aceptación

1. Un quiz con `max_attempts = N > 0` bloquea reintentos al llegar a N intentos; con `0` no limita.
2. Un quiz aprobado crea/actualiza `acad_progress` con `completed = true` sin perder `seconds_watched` (el RPC aplica `GREATEST`).
3. El docente puede editar pregunta, título, porcentaje (incluido `0`) e intentos.
4. `TaskReview` guarda únicamente estados permitidos por el `CHECK` de la BD.
5. El alumno puede reenviar una tarea en `needs_changes` o `rejected` y ve el plazo sugerido.
6. El docente puede crear un recurso `Enlace` con URL válida sin subir archivo.
7. Typecheck de Academy en exit `0`.
