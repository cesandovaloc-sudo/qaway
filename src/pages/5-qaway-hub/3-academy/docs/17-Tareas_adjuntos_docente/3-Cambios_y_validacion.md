# 3 · Cambios y validación — adjuntos y edición de tareas docentes

**Fecha:** 2026-12-18 · **Commit:** pendiente de registrar tras el cierre

## 1. Nivel BD compartida (Supabase Central `qrusdsqgygfolxfrafyd`)

### Migración `[EJECUTADO Y VALIDADO — 2026-12-18]`

| Remoto (MCP) | Local | Resultado |
|---|---|---|
| `20261218123000_acad_task_attachment_columns` | `supabase/migrations/00024_acad_task_attachment_columns.sql` | `{"success": true}`; columnas verificadas después con `information_schema` |

SQL ejecutado: `add column if not exists attachment_path text`, `add column if not exists attachment_name text` y `COMMENT ON COLUMN` para ambas. El archivo local incluye el rollback comentado. **No se creó bucket, política, trigger ni función nueva.**

Verificación posterior:

```text
attachment_name | text | YES
attachment_path | text | YES
tasks=10 | with_attachment=0 | probe_objects=0
```

Las 10 tareas existentes quedaron con `attachment_path = NULL`; no se modificaron datos de producción.

## 2. Nivel app específica (`3-academy`)

| Archivo | Cambio |
|---|---|
| `src/lib/services/tasks.ts` | `TASK_SELECT` incluye las 2 columnas nuevas; `attachment_url` se calcula en memoria; `uploadTaskFile`, `uploadTaskAttachment`, `createLessonTaskWithAttachment`, `updateLessonTask`, `updateLessonTaskWithAttachment`, `removeTaskAttachment`, `deleteLessonTaskWithAttachment`; `MAX_TASK_ATTACHMENT_BYTES = 20 MB` |
| `src/components/teacher/TaskEditor.tsx` | Botón **Editar** por tarea, input de archivo en crear/editar, **Quitar** del adjunto actual, enlace firmado y nombre del archivo; mismos tokens y modal de confirmación |
| `src/pages/teacher/CourseManage.tsx` | `courseId={course.id}` en los 2 montajes de `TaskEditor` (`:1633` y `:1962`) |
| `src/components/student/TaskSubmitter.tsx` | Muestra “Archivo de la tarea” con enlace firmado o texto `no disponible` |

Funciones preexistentes (`getSubmissions`, `submitTask`, `reviewSubmission`, `getPendingSubmissions`, `createLessonTask`, `deleteLessonTask`) conservaron su comportamiento; el diff confirmó que solo cambió el `select` de `getLessonTasks`/`createLessonTask`.

## 3. `qaway-validation-gate` — rendimiento

Misma consulta, mismo rol `authenticated`, con `EXPLAIN (ANALYZE, BUFFERS)`:

| Momento | Select | Tiempo | Buffers |
|---|---|---|---|
| Antes | `id, title, description, due_days` | `41.448..41.461 ms` | `shared hit=705` |
| Después | `id, title, description, due_days, created_at, attachment_path, attachment_name` | `13.212..13.225 ms` | `shared hit=705` |

- Plan: `Index Scan using idx_acad_tasks_lesson`, sin función RLS dentro de un `Seq Scan` sobre la tabla consultada.
- Filas al navegador: 1 por lección en la prueba (muy por debajo de 5.000).
- Resolución de firmas: **1 lote** (`createSignedUrls(paths, 3600)`), sin `await` por fila.
- Paridad de filas: 10 tareas antes y después.

## 4. `security-audit` guiado — barrido y pruebas negativas

### Barrido estático

| Control | Resultado |
|---|---|
| Secretos/claves literal en los archivos tocados | 0. El hallazgo del inventario en `send-course-offer/index.ts` era `Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')`, no una clave |
| `anon` en `acad_tasks` | Sin grants; `SET ROLE anon; SELECT` → `42501 permission denied` |
| `USING (true)` / `WITH CHECK (true)` | No aparece en las políticas de `acad_tasks` ni en las de `acad_resources` |
| `SECURITY DEFINER` nuevo | Ninguno |
| Políticas Storage `acad_resources` | `insert`/`select` exigen prefijo `<course_id>` y membresía activa; `delete`/`update` exigen `owner` o plataforma admin |

### Pruebas negativas (transacciones con `ROLLBACK`; 0 filas persistidas)

| # | Actor | Acción | Esperado | Observado |
|---|---|---|---|---|
| 1 | Editor `8e815f46…` del tenant `ac163520…` | UPDATE de tarea `0e3fd600…` (su curso) | 1 fila | `updated_task` devuelto ✅ |
| 2 | Admin `951e98cc…` del tenant `cca43242…` | UPDATE de la misma tarea (tenant ajeno) | 0 filas | Sin filas ✅ |
| 3 | Alumno `afca6239…` del tenant `ac163520…` | UPDATE de la misma tarea | 0 filas | Sin filas ✅ |
| 4 | `anon` | SELECT en `acad_tasks` | Rechazo | `42501 permission denied` ✅ |
| 5 | Editor `8e815f46…` | INSERT en `acad_resources/4906fbcf…/tasks/…` (su curso) | 1 fila | `name` devuelto ✅ |
| 6 | Admin `951e98cc…` | INSERT en `acad_resources/4906fbcf…/tasks/…` (curso ajeno) | Rechazo | `42501 new row violates row-level security policy for table "objects"` ✅ |

Verificación final: `probe_rows = 0`, `probe_objects = 0`.

**Riesgo residual aceptado:** `attachment_path` es escribible por un docente autorizado de la tabla. Un cliente modificado podría apuntar a una ruta arbitraria, pero no puede subir ni firmar objetos fuera de los cursos de su tenant (prueba 6), y la URL se resuelve con las políticas de Storage. Se registra como deuda, no como hallazgo confirmado.

## 5. Compilación y diffs

| Comando | Resultado |
|---|---|
| `npm run typecheck` (en `3-academy`) | Exit `0`, sin errores |
| `npm run lint` | Sin errores. Warnings `react(set-state-in-effect)` en `TaskEditor.tsx:70` y `:77` ya existían en `HEAD` (comprobado con `git show`); `TaskSubmitter.tsx:38` también era preexistente. No se agregaron warnings nuevos |
| `git diff --check -- src/pages/5-qaway-hub/3-academy` | Sin errores de whitespace; solo avisos informativos `LF will be replaced by CRLF` por `core.autocrlf` |
| `npm run build` | No ejecutado (regla del bootstrap) |

## 6. Estado

- **Cubierto:** diagnóstico, modelo de datos, servicio, pantalla docente, lectura del alumno, rendimiento, seguridad SQL/Storage y documentación.
- **Pendiente (declarado):** validación E2E con sesión real en `https://www.qawaylab.com/academy/app/docente/cursos/introducci-n-a-la-materia`, subida de archivo por alumno, limpieza de huérfanos por borrado externo de tareas.
- **Sin cambios visuales de shell, rutas ni tokens**; el cambio es puntual sobre el flujo de tareas.
