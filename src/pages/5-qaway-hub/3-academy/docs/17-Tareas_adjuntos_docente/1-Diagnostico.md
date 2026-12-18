# 1 · Diagnóstico — adjuntos y edición de tareas en el panel docente

**Fecha:** 2026-12-18

**App:** `3-academy` · **Supabase:** Central `qrusdsqgygfolxfrafyd`

**Marco:** `qaway-app-bootstrap` (modo visual **A — conservar estilo actual, mejoras puntuales**) · `qaway-validation-gate` · `supabase-postgres-best-practices` · `security-audit` (guiado)

## 0. Alcance reportado

El usuario reportó que en el panel docente no se pueden subir archivos al crear una tarea y que una tarea ya creada no se puede editar. URL verificada: `https://www.qawaylab.com/academy/app/docente/cursos/introducci-n-a-la-materia`.

- La URL pública devuelve únicamente el shell SPA (`Qaway Lab | Marcas, sistemas digitales y formacion con IA`); no expone estado de la tarea sin sesión.
- La ruta `/academy/app/docente/cursos/:slug` existe y monta `CourseManage`, que a su vez monta `TaskEditor`. La verificación funcional con sesión autenticada queda registrada como pendiente (§4).

## 1. Nivel app específica (`3-academy/src`)

| Punto medido | Evidencia | Resultado |
|---|---|---|
| Editor docente | `src/components/teacher/TaskEditor.tsx` (original, `HEAD`) | Solo `createLessonTask` y `deleteLessonTask`. No existe acción de edición. |
| Montaje | `src/pages/teacher/CourseManage.tsx:1633` y `:1962` | `TaskEditor` recibía solo `lessonId` y `defaultCollapsed`; no recibía `courseId`. |
| Servicio de tareas | `src/lib/services/tasks.ts` | `getLessonTasks` seleccionaba `id, title, description, due_days`. No había campos de adjunto ni funciones de upload/update/remove. |
| Entrega del alumno | `src/components/student/TaskSubmitter.tsx` | Solo aceptaba `file_url` pegado como texto y notas; no mostraba material adjunto por el docente. |
| Patrón ya existente | `src/lib/services/resources.ts:225-284` | Los recursos de lección ya suben a `acad_resources` con ruta interna `${courseId}/${lessonId}/...` y resuelven URLs firmadas en lote. Patrón reutilizable. |

Causa raíz: **no existía columna de adjunto en `acad_tasks` ni servicio/UI que la escribiera**. No era un fallo de permisos ni de carga diferida.

## 2. Nivel BD compartida (Supabase Central)

### `public.acad_tasks` — columnas reales antes del cambio

`id uuid NOT NULL`, `lesson_id uuid NOT NULL`, `title text NOT NULL`, `description text`, `due_days integer`, `created_at timestamptz NOT NULL`, `updated_at timestamptz NOT NULL`. Trigger `trg_acad_tasks_updated BEFORE UPDATE` (`handle_updated_at()`). **Sin columnas de adjunto.**

### Storage

| Bucket | Público | Límite | Uso |
|---|---|---|---|
| `acad_resources` | `false` | 52.428.800 bytes (50 MB) | Recursos y ahora adjuntos de tareas; MIME permitidos: PDF, ZIP, DOCX, XLSX, PPTX, TXT, CSV, PNG, JPEG, WEBP |

Políticas `storage.objects` relevantes (leídas de `pg_policies`):

- `acad_resources_auth_insert`: exige `bucket_id = 'acad_resources'` y que `(storage.foldername(name))[1]` sea el `id` de un curso cuyo tenant tenga al usuario como `admin`/`editor` activo (o plataforma admin).
- `acad_resources_auth_select`: mismo prefijo de curso, con membresía activa de **cualquier** rol (permite emitir URL firmada al alumno).
- `acad_resources_auth_delete` / `acad_resources_auth_update`: solo `owner` del objeto o plataforma admin.

Conclusión: **no hacía falta bucket ni política nueva**. La ruta `${courseId}/tasks/${taskId}/...` cumple el contrato de prefijo ya vigente.

### Volumen y línea base de rendimiento

- Conteo previo: `acad_tasks = 10`, `acad_submissions = 1`, `acad_resources = 21`.
- Línea base con rol `authenticated` (docente editor `c4e1bf2e…`, tenant `cafdbee3…`):

```text
Index Scan using idx_acad_tasks_lesson on acad_tasks
  actual time=41.448..41.461 rows=1 loops=1
  Buffers: shared hit=705
```

La consulta ya usaba el índice `idx_acad_tasks_lesson`; el costo venía de las políticas RLS, no del nuevo campo.

### Seguridad comprobada antes de tocar código

- `acad_tasks` tiene RLS con políticas separadas `acad_tasks_manage_tenant` (ALL) y `acad_tasks_select` (SELECT), ambas `TO authenticated` y basadas en `acad_can_manage_course` / `acad_can_access_course_material`.
- No aparece `anon` en `information_schema.role_table_grants` de `acad_tasks`; no hay `USING (true)` en esas políticas.
- `acad_can_manage_course(uuid)` es `STABLE SECURITY DEFINER`, con `search_path = public, pg_temp` y decide por `core_tenant_memberships` activa con rol `admin`/`editor`.

## 3. Decisión de diseño

Al no existir columna de adjunto, el `qaway-validation-gate` exigió detenerse ante un cambio de modelo. Se presentó el plan mínimo y fue **aprobado por el usuario** antes de ejecutarlo:

- reutilizar `acad_resources` (bucket privado existente);
- guardar solo **ruta interna** en `acad_tasks` (`attachment_path`, `attachment_name`);
- resolver la ruta a **URL firmada de 1 hora** en lectura, en un único lote;
- sin tabla nueva, sin bucket nuevo y sin política RLS nueva.

Se descartó: pedir al alumno que pegue una URL, crear un bucket paralelo y rediseñar la UI (el usuario pidió expresamente **no** cambiar diseño).

## 4. Fuera de alcance / deuda declarada

- No se implementó subida de archivos por parte del **alumno** (el usuario eligió solo el flujo docente).
- No se ejecutó navegación E2E con sesión real en el navegador; la evidencia de esta ronda es SQL + typecheck + diff.
- `due_days` sigue sin control en el editor (comportamiento previo).
- Si una tarea se elimina por fuera de la app, el archivo de Storage puede quedar huérfano; la limpieza desde la UI sí se hace.
