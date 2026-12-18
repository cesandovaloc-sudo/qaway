# 1 · Diagnóstico — tareas, recursos y quizzes de Academy

**Fecha:** 2026-12-18
**Alcance:** app específica `src/pages/5-qaway-hub/3-academy/` (sin DDL ni cambios de esquema).

## 1. Evidencia revisada

| Capa | Archivos verificados |
|---|---|
| Quizzes | `src/lib/services/quizzes.ts`, `src/components/student/QuizPlayer.tsx`, `src/components/teacher/QuizEditor.tsx`, `src/lib/types.ts` |
| Progreso | `src/lib/services/progressV2.ts`, `src/hooks/useVideoProgressV2.ts`, `src/pages/student/LessonV2.tsx` |
| Tareas | `src/lib/services/tasks.ts`, `src/components/student/TaskSubmitter.tsx`, `src/components/teacher/TaskEditor.tsx`, `src/pages/teacher/TaskReview.tsx`, `src/pages/teacher/Dashboard.tsx` |
| Recursos | `src/lib/services/resources.ts`, `src/components/student/ResourcePreview.tsx`, `src/pages/student/Resources.tsx`, `src/pages/teacher/CourseManage.tsx` |
| Esquema | `supabase/migrations/20261206111000_unify_academy_acad_schema.sql` |
| CSS | `src/shared/styles/academy.css` (tokens `.academy-app-root` y fichas `.acad-section-*`) |

## 2. Hallazgos verificados

### 2.1 Quizzes

1. **`max_attempts` no se aplicaba.** `QuizPlayer` comparaba `(bestAttempt as QuizAttempt & { attempts?: number })?.attempts`, campo que no existe en `acad_quiz_attempts`; el límite siempre daba falsy y el estudiante podía reintentar sin fin.
2. **Aprobar la práctica no completaba la lección.** El progreso solo lo escribía el video al 95 % (`acad_update_lesson_progress` vía `useVideoProgressV2`). `QuizPlayer` no llamaba a `updateLessonProgressV2` ni notificaba a `LessonV2`.
3. **No había edición de preguntas ni de ajustes validados.** `updateQuestion` existía en `quizzes.ts` pero no tenía UI. El título no se podía editar. "Nota mínima (%)" se guardaba con `passingScore || 70`, por lo que un `0` se convertía en `70`.
4. **La vista del estudiante no mostraba inicio ni intentos.** Saltaba directo a la primera pregunta o a resultados y no indicaba intentos usados, límite ni si ya había aprobado.
5. **El botón "Enviar" solo aparecía con todas las respuestas.** No había aviso de cuántas faltaban ni navegación accesible por número de pregunta.

### 2.2 Tareas

6. **Desalineación de estados con la BD.** El `CHECK` de `acad_submissions.status` acepta `pending`, `approved`, `rejected`, `needs_changes`. `TaskReview` escribía `reviewed` y `returned`; `TaskSubmitter` esperaba `needs_revision` y `returned`. Escribir un estado fuera del `CHECK` falla y un alumno con `needs_changes` no podía reenviar.
7. **`due_days` sin UI.** La columna y el servicio ya soportaban el plazo relativo, pero ni `TaskEditor` ni `TaskSubmitter` lo mostraban o editaban.
8. **`grade` se trataba como número.** En `acad_submissions.grade` es `text`; `TaskSubmitter` comprobaba `typeof sub.grade === 'number'` y nunca lo mostraba.

### 2.3 Recursos

9. **El tipo "Enlace" exigía archivo.** `UploadForm` obligaba a seleccionar un `File` para todos los tipos, aunque `acad_resources.file_url` ya admite URLs `http(s)` y `resolveResourceUrls` las respeta.
10. **Word y Excel aparecían como "Vista previa"** en `Resources.tsx` y `LessonV2.tsx`, pero `ResourcePreview` solo incrusta PDF; para el resto muestra el aviso de abrir/descargar.
11. **Los enlaces externos se rotulaban "Descargar"** en recursos del docente y del alumno, aunque el atributo `download` no aplica a un enlace externo.

## 3. Nivel de impacto

- **App específica:** todos los cambios de esta ronda viven en `src/pages/5-qaway-hub/3-academy/`.
- **BD compartida:** sin cambios. No se creó ni ejecutó migración. Los estados de tarea se alinean al `CHECK` existente y se normalizan los valores legados en lectura.
- **CSS:** no se agregaron reglas nuevas a `academy.css` en esta ronda; se reutilizaron clases y tokens ya existentes (`.acad-section-*`, `.badge-*`, `.btn-*`, `.card`, `.card-soft`, `.input-field`, `.label-field`, `.acad-desc-textarea`, `.content-meta`, `.card-title`).
