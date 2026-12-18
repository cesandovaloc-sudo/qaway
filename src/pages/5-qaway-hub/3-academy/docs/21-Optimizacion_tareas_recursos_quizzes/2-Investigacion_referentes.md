# 2 · Investigación de referentes y prácticas adoptadas

**Fecha:** 2026-12-18
**Criterio:** contrastar el diseño con repositorios y documentación abiertos de LMS y motores de evaluación. No se implementó nada "de memoria": cada patrón aplicado tiene fuente.

## 1. Fuentes consultadas

| Fuente | URL | Aportes relevantes |
|---|---|---|
| euron-open-lms — Assessments (arquitectura) | https://github.com/euron-sde-team/euron-open-lms/blob/main/docs/architecture/assessments.md | Tipos `SINGLE`, `MULTI`, `TRUE_FALSE`, `SHORT_TEXT`; política de intentos cuenta intentos cerrados; la presentación del intento nunca envía respuesta correcta ni explicación; tarjeta de quiz (`quizOverview`) muestra conteo, nota de aprobación, límite y intentos previos |
| Frappe LMS — Quizzes | https://www.greptile.com/grepository/frappe/lms/docs/quizzes | Ajustes de autoría (aprobación, límite de intentos, orden, retroalimentación); modelos de pregunta (opciones, entrada escrita, abierta); separación entre quiz (auto-calificado) y tarea (revisión) |
| Frappe LMS — Assessments | https://www.greptile.com/grepository/frappe/lms/docs/assessments | Los resultados se derivan de reglas guardadas, no de datos del cliente; tareas con estado y comentario del evaluador |
| Moodle — Quiz settings | https://docs.moodle.org/en/Quiz_settings | Comportamiento de pregunta, intentos, retroalimentación inmediata, repetición y revisión |
| Moodle — Effective quiz practices | https://docs.moodle.org/503/en/Effective_quiz_practices | Variantes aleatorias y análisis de preguntas para mejores prácticas docentes |
| Canvas LMS — Getting started with Canvas Quizzes | https://learn.canvas.cornell.edu/getting-started-with-canvas-quizzes | Diferencia entre práctica y evaluación calificada; intentos múltiples en práctica |
| Canvas LMS — `RubricTab.jsx` | https://github.com/instructure/canvas-lms/blob/master/ui/features/assignments_show_student/react/components/RubricTab.jsx | Rúbrica para revisión de entregas |
| GoHyperLevel — Quizzes & certificates | https://github.com/BAISESYSTEMS/GoHyperLevel/blob/main/docs/quizzes-certificates.md | Nota de aprobación 1–100, `0 = ilimitado`, política de mostrar soluciones, mezcla de preguntas/opciones, cola de revisión y cierre de lección al aprobar |
| LearnHouse — Assignments | https://github.com/learnhouse/learnhouse/blob/dev/docs/content/platform/assignments/index.mdx | Fecha límite, tipos de calificación, intentos máximos, reintentos y revelar respuestas tras calificar |
| LearnHouse — `AssignmentTools.tsx` | https://github.com/learnhouse/learnhouse/blob/dev/apps/web/components/Objects/Activities/Assignment/AssignmentTools.tsx | Regla de reintento: permitido si hay intentos disponibles y no venció el plazo |
| RAITHub — Quiz engine | https://www.raithub.com/blog/quiz-assessment-engine-development | Banco de preguntas, aleatorización, integridad y calificación; opción múltiple con puntaje todo-o-nada para evitar "marcar todo" |

## 2. Patrones adoptados en esta ronda

| Patrón | Fuente principal | Implementación en Academy |
|---|---|---|
| Tarjeta inicial de práctica con conteo, aprobación, intentos y mejor resultado | euron-open-lms (`quizOverview`) | `QuizPlayer`: fase `overview` antes de responder y botón `Revisar respuestas` si ya hay intentos |
| Límite de intentos contado con intentos reales | euron-open-lms / GoHyperLevel / LearnHouse | `getStudentAttempts` + `attemptsUsed`; sin reintento cuando se alcanza `max_attempts` |
| Aprobar completa la actividad de la lección | GoHyperLevel ("lesson completes if passed") | Al aprobar: `updateLessonProgressV2(lessonId, { completed: true })` y `LessonV2` refresca el progreso |
| Estado de resultados con nota, aprobación y revisión con explicación | euron-open-lms / Frappe LMS | Vista `results` con badge aprobado/no aprobado, mejor intento, límite y revisión por pregunta |
| No permitir envío incompleto y mostrar progreso | Moodle / Canvas | Aviso de preguntas faltantes, botón deshabilitado hasta completar y navegación por puntos accesible |
| Edición completa de preguntas y ajustes del docente | Frappe LMS (autoría) | `QuizEditor` usa `updateQuestion`, edita título y guarda ajustes validados con botón explícito |
| Etiqueta clara del porcentaje de aprobación | GoHyperLevel ("Bestanden ab (%)") | Copia docente: "Porcentaje para aprobar (%)" + nota de que no asigna nota al curso |
| Estados de entrega normalizados a la BD | Frappe LMS (estado + comentario del evaluador) | `normalizeSubmissionStatus`; `TaskReview` escribe `approved`, `needs_changes`, `rejected` |
| Plazo visible para el estudiante | LearnHouse (due date) | `due_days` editable en `TaskEditor` y visible en `TaskSubmitter` |
| Enlaces externos como recurso sin archivo | Frappe LMS (recursos/enlaces) | `createLinkResource` + formulario condicional `Enlace` y acción "Abrir enlace" |
| Vista previa solo para formatos soportados | — | `PREVIEWABLE_TYPES = ['PDF']` en lista de recursos y lección |

## 3. Patrones identificados pero diferidos

Estos requieren DDL o cambios de contrato que no se ejecutan en esta ronda:

- Preguntas de respuesta múltiple correcta, verdadero/falso y respuesta corta (euron-open-lms, Frappe LMS, H5P).
- Límite de tiempo y calendario de disponibilidad (`time_limit_seconds`, ventanas) (Moodle, Frappe LMS).
- Mezcla de preguntas y opciones persistida por intento (Moodle, GoHyperLevel).
- Banco de preguntas por módulo/curso y examen final (Moodle, RAITHub).
- Rúbricas con criterios y puntaje por criterio (Canvas `RubricTab`, LearnHouse).
- Archivo adjunto del alumno en la entrega (hoy solo URL/notas; bucket y política nuevos).
- Calificación numérica configurable y liberación de respuestas según política (LearnHouse).

Cada uno queda como candidato para una siguiente iniciativa con migración propia y validación E2E.
