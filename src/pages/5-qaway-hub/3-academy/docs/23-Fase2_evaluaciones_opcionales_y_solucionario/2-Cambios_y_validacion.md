# 2 · Cambios y validación — Fase 2A Academy

**Estado: [EJECUTADO Y VALIDADO]** · Fecha: 2026-12-18
Proyecto Supabase: `qrusdsqgygfolxfrafyd`
Alcance: **BD compartida (`acad_*` + política `acad_resources_auth_select` en `storage.objects`)**. Sin cambios de frontend ni build.

## Migración aplicada

- Archivo final versionado: `supabase/migrations/20261218230000_acad_fase2_evaluaciones_checkpoints_solucionario.sql`
- Ejecución: vía `execute_sql` del MCP `supabase` (idempotente). Para evitar `DROP POLICY` destructivo, la política `acad_resources_auth_select` se actualizó atómicamente con `ALTER POLICY`.
- Mejora aplicada sobre el borrador original al revisar `storage.foldername`: se envolvió `[2] = 'tasks'` y `[4] = 'solution'` con `COALESCE(..., false)` (para que rutas cortas con segmentos `NULL` como `<courseId>/foo.pdf` o `<courseId>/tasks/foo.pdf` no evalúen `NOT NULL` y sean denegadas accidentalmente) y se envolvió `is_platform_admin()` en `(SELECT public.is_platform_admin())`.

## Verificación en vivo (2026-12-18)

### 1. Columnas y tipos
- `acad_lessons.item_type`: `text NULL` (CHECK `IS NULL OR IN ('video','reading','task','quiz')`).
- `acad_quizzes.exam_kind`: `text NOT NULL DEFAULT 'practice'` (CHECK `IN ('entry','practice','final')`).
- `acad_courses.assessment_settings`: `jsonb NOT NULL DEFAULT '{"entry_exam":false,"practice_quizzes":true,"final_exam":false,"video_checkpoints":false}'::jsonb` (CHECK `jsonb_typeof = 'object'`).
- `acad_tasks.solution_path`: `text NULL`.
- `acad_tasks.solution_name`: `text NULL`.
- `acad_tasks.solution_visibility`: `text NOT NULL DEFAULT 'after_submit'` (CHECK `IN ('after_submit','after_review')`).
- `acad_tasks.has_solution`: `boolean GENERATED ALWAYS AS (solution_path IS NOT NULL) STORED`.
- `acad_video_checkpoints`: 12 columnas según especificación, PK `id`, FK `lesson_id -> acad_lessons(id) ON DELETE CASCADE`, UNIQUE `(lesson_id, at_second)`, CHECKs de `at_second >= 0`, `kind IN ('question','note')`, `options` array/null, `correct_index >= 0/null`.

### 2. Índices, trigger y RLS en `acad_video_checkpoints`
- Índices: `acad_video_checkpoints_pkey`, `acad_video_checkpoints_lesson_second_key`, `idx_acad_video_checkpoints_lesson`.
- Trigger: `trg_acad_video_checkpoints_updated` -> `handle_updated_at()`.
- `relrowsecurity = true`.
- Políticas (`TO authenticated`, sin `anon`): `acad_video_checkpoints_select`, `acad_video_checkpoints_insert`, `acad_video_checkpoints_update`, `acad_video_checkpoints_delete`.

### 3. Funciones `SECURITY DEFINER` y privilegios
| Función | `prosecdef` | `search_path` | `anon` | `authenticated` |
|---|---|---|---|---|
| `acad_can_read_task_solution(p_task_id uuid)` | `true` | `public, pg_temp` | `false` | `true` |
| `acad_get_task_solution(p_task_id uuid)` | `true` | `public, pg_temp` | `false` | `true` |
| `acad_can_read_task_solution_object(p_name text)` | `true` | `public, pg_temp` | `false` | `true` |

Privilegios por columna en `acad_tasks`:
- `authenticated`: `SELECT` permitido en `id, lesson_id, title, description, due_days, created_at, updated_at, attachment_path, attachment_name, solution_visibility, has_solution`.
- `authenticated`: `SELECT` **denegado** (`false`) en `solution_path` y `solution_name`.
- `anon`: `SELECT` **denegado** (`false`) en `acad_video_checkpoints`.

### 4. Conteo de filas intacto y prueba negativa
- Conteos: `courses=25`, `modules=34`, `lessons=67` (todas con `item_type IS NULL`), `quizzes=8` (todas con `exam_kind='practice'`), `tasks=13` (todas con `solution_visibility='after_submit'` y `has_solution=false`), `submissions=1`, `checkpoints=0`.
- Prueba negativa ejecutada con `SET LOCAL ROLE authenticated` (sin JWT) y `SET LOCAL ROLE anon`:
  - `SELECT solution_path FROM acad_tasks` -> `insufficient_privilege` ✅
  - `SELECT * FROM acad_get_task_solution(<task_id>)` -> `0` filas ✅
  - `SELECT * FROM acad_video_checkpoints` -> `0` filas ✅
  - `acad_can_read_task_solution_object('not-a-uuid/tasks/not-a-uuid/solution/a.pdf')` -> `false` ✅
  - `SET LOCAL ROLE anon; SELECT id FROM acad_video_checkpoints` -> `insufficient_privilege` ✅

### 5. Storage (`storage.objects` · `acad_resources_auth_select`)
- Actualizada vía `ALTER POLICY`: mantiene acceso por membresía activa del tenant / platform admin y exige `acad_can_read_task_solution_object(name)` cuando la ruta coincide con `<courseId>/tasks/<taskId>/solution/...`.
- `COALESCE(..., false)` aplicado en segmentos `[2]` y `[4]` para no bloquear rutas cortas.

### 6. Security Advisors (`get_advisors` · `security`)
- Sin `ERROR` ni `WARN` de `anon_security_definer_function_executable`, `rls_enabled_no_policy`, `function_search_path_mutable` ni `security_definer_view` sobre objetos de Fase 2A.
- Único aviso que menciona Fase 2A: `[WARN] authenticated_security_definer_function_executable` para `acad_can_read_task_solution`, `acad_can_read_task_solution_object` y `acad_get_task_solution` — **esperado e intencional** (necesarias para RPC/RLS con `authenticated` y blindadas con `search_path = public, pg_temp`, `REVOKE ALL FROM public, anon` y validación interna de `auth.uid()` / `acad_can_manage_course`).
- Los otros avisos (`extension_in_public`, `auth_leaked_password_protection`, `security_definer_view`, `function_search_path_mutable`, `rls_enabled_no_policy`, `anon_security_definer_function_executable`) son preexistentes y fuera del alcance de Fase 2A.

## Pendientes / notas para Fase 2B (frontend)
- **Importante**: no usar `select('*')` en `acad_tasks` desde el frontend (`solution_path` y `solution_name` no tienen `GRANT SELECT` para `authenticated`). Usar columnas explícitas incluyendo `has_solution, solution_visibility`, y para obtener la ruta del solucionario llamar a la RPC `acad_get_task_solution(p_task_id)`.
- Subir archivos de solucionario al bucket privado `acad_resources` bajo la ruta `<courseId>/tasks/<taskId>/solution/<ts>-nombre.ext` para que la política de Storage aplique el bloqueo automáticamente.
