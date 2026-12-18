# 4 · Cambios y validación

**Fecha:** 2026-12-18
**Nivel BD compartida:** sin cambios (sin DDL, sin migración, sin datos tocados).
**Nivel app específica:** cambios en `src/pages/5-qaway-hub/3-academy/`.

## 1. Archivos modificados

| Archivo | Cambio |
|---|---|
| `src/components/student/QuizPlayer.tsx` | Vista inicial de práctica, intentos reales y límite, envío completo, completar lección al aprobar, revisión y accesibilidad |
| `src/components/teacher/QuizEditor.tsx` | Edición de preguntas, formulario de ajustes validado (título, porcentaje 0–100, intentos), copia clara |
| `src/lib/services/tasks.ts` | `SubmissionStatus`, `normalizeSubmissionStatus` |
| `src/components/student/TaskSubmitter.tsx` | Estados normalizados, reenvío correcto, plazo, fecha, `grade` texto, validación de URL, tokens CSS |
| `src/components/teacher/TaskEditor.tsx` | Campo y validación de `due_days` en crear/editar y visualización en lista |
| `src/pages/teacher/TaskReview.tsx` | Estados canónicos de BD en filtros, conteos, badges y guardado; normalización de legados |
| `src/pages/teacher/Dashboard.tsx` | Conteo de entregas revisadas con estados canónicos/legados |
| `src/lib/services/resources.ts` | `createLinkResource` para enlaces externos |
| `src/pages/teacher/CourseManage.tsx` | Alta de recurso `Enlace` por URL; iconos/tooltips de enlace |
| `src/pages/student/Resources.tsx` | Vista previa solo PDF; acción "Abrir enlace" sin `download` |
| `src/pages/student/LessonV2.tsx` | `onPassed` para refrescar progreso; vista previa solo PDF; acción de enlace |
| `src/components/student/ResourcePreview.tsx` | Distinción enlace/archivo en acciones y encabezado |

No se modificó `academy.css` en esta ronda. Los cambios previos sin commitear en `QuizEditor.tsx`, `TaskEditor.tsx`, `CourseManage.tsx` y `academy.css` se conservaron y se tomó su base de clases `acad-section-*`.

## 2. Validación ejecutada

| Comprobación | Resultado |
|---|---|
| `npx tsc --noEmit -p "src/pages/5-qaway-hub/3-academy/tsconfig.json"` desde la raíz del repo | Exit `0`, sin errores |
| `npm run build` | No ejecutado (prohibido por `AGENTS.md` sin autorización) |
| Prueba en navegador / E2E | No ejecutada en esta ronda |
| Migraciones SQL | Ninguna; no se tocó Supabase |

## 3. Pendiente declarado

- Probar en navegador con sesión real: intentos de quiz, paso a "Lección completada", edición de pregunta/ajustes, reenvío de tarea y alta de recurso `Enlace`.
- Verificar contra Supabase Central que el `CHECK` real de `acad_submissions.status` coincide con la migración versionada (`pending`, `approved`, `rejected`, `needs_changes`). Si en remoto existiera un conjunto distinto, la normalización de lectura evita romper la UI, pero el guardado de `TaskReview` debe alinearse a la restricción vigente.
- Siguientes mejoras con DDL propio: tipos de pregunta adicionales, límite de tiempo, mezcla persistida, banco de preguntas, rúbricas, adjunto de entrega del alumno y nota numérica configurable (ver `2-Investigacion_referentes.md`).
