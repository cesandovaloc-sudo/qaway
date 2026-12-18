# 1 · Diagnóstico y SQL (borrador) — Fase 2A Academy

Fecha: 2026-12-18 · Proyecto Supabase `qrusdsqgygfolxfrafyd` · Alcance: **BD compartida (solo tablas `acad_*` y política de `storage.objects` del bucket `acad_resources`)**. Sin cambios de frontend.

## Estado verificado en vivo (solo lectura)

| Objeto | Hallazgo |
|---|---|
| `acad_lessons` | 67 filas. Sin `item_type`. CHECK `status in (draft,published)`. Trigger `trg_acad_lessons_updated`. RLS: `acad_lessons_write` (ALL, manage), `auth_read` (read_course), `anon_read` (cursos públicos). |
| `acad_quizzes` | 8 filas. Sin `exam_kind`. CHECK `passing_score 0..100`. Índice `idx_acad_quizzes_lesson`. RLS: `manage_tenant` (ALL) + `select` (`acad_can_manage_course OR acad_can_access_course_material`) vía `lesson -> module`. |
| `acad_quiz_questions` | Mismo patrón que quizzes, navegando `quiz -> lesson -> module`. |
| `acad_tasks` | 13 filas. Columnas `attachment_path/attachment_name`. RLS `manage_tenant` (ALL) + `select` (manage OR access_material). Grant de tabla `SELECT` a `authenticated`. |
| `acad_courses` | 25 filas. Trigger `trg_acad_courses_protect_pricing` + `updated`. |
| `acad_submissions` | 1 fila (`approved`). `status` CHECK: `pending, approved, rejected, needs_changes`. `reviewed_at` nullable. |
| `acad_can_manage_course` / `acad_can_read_course` / `acad_can_access_course_material` | `SECURITY DEFINER`, `search_path = public, pg_temp`, usan `(select auth.uid())`. |
| `handle_updated_at()` | Existe (plpgsql, search_path fijado). |
| Bucket `acad_resources` | Privado, 50 MB, MIME pdf/zip/office/txt/csv/png/jpg/webp. Adjuntos de tareas en `<courseId>/tasks/<taskId>/<ts>-nombre.ext` (`tasks.ts:214`). 0 objetos bajo `/solution/`. |

### Riesgos detectados

1. **Columna expuesta**: la política `acad_tasks_select` permite al alumno leer **todas** las columnas de `acad_tasks`; si se agrega `solution_path` sin más, el alumno la obtiene antes de entregar. Solución estructural: privilegio por columna (`REVOKE SELECT` de tabla + `GRANT SELECT (cols)` sin `solution_path/solution_name`). Todas las lecturas actuales del frontend usan columnas explícitas (`TASK_SELECT`, embeds en `activity.ts`, `admin/Dashboard.tsx`, `teacher/Dashboard.tsx`, `TaskReview.tsx`), así que no se rompen. Se añade `has_solution` (generada) para que la UI sepa si existe solucionario sin conocer la ruta.
2. **Storage**: `acad_resources_auth_select` deja a **cualquier miembro activo del tenant** (alumno incluido) leer/listar cualquier archivo cuyo primer segmento sea un curso del tenant. Un alumno podría listar `<courseId>/tasks/<taskId>/solution/` y descargarlo. Ajuste mínimo: se conserva la política tal cual y se añade la condición de que, si la ruta es `<c>/tasks/<t>/solution/...`, se exija `acad_can_read_task_solution_object(name)` (gestor del curso o alumno que cumple la regla, validando además que la tarea pertenezca al curso de la carpeta). Riesgo bajo: hoy no existe ningún objeto bajo `/solution/`, el resto de rutas queda idéntico. Con esto el alumno habilitado puede crear su URL firmada con su propia sesión tras `acad_get_task_solution`.

### Notas

- `acad_video_checkpoints` expone `correct_index` al alumno igual que `acad_quiz_questions` hoy (mismo patrón pedido). Si se quiere ocultar, se hará en una fase posterior con función de corrección en servidor.
- Las políticas por fila usan las funciones `SECURITY DEFINER` con argumento de columna (no envolvibles en `(select ...)` sin perder la correlación), igual que quizzes; `auth.uid()` sí va envuelto.

## SQL propuesto (idéntico al aplicado)

```sql
-- =====================================================================
-- Qaway Academy Â· Fase 2A Â· Evaluaciones opcionales, checkpoints de video
-- y solucionario de tareas.
-- Proyecto: qrusdsqgygfolxfrafyd
-- Idempotente y compatible hacia atrÃ¡s (todas las filas actuales quedan
-- igual gracias a NULL / DEFAULT).
-- DocumentaciÃ³n: src/pages/5-qaway-hub/3-academy/docs/23-Fase2_evaluaciones_opcionales_y_solucionario/
-- =====================================================================

-- 1. acad_lessons.item_type (NULL = el frontend lo deriva como hoy)
ALTER TABLE public.acad_lessons ADD COLUMN IF NOT EXISTS item_type text NULL;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'acad_lessons_item_type_check'
                 AND conrelid = 'public.acad_lessons'::regclass) THEN
    ALTER TABLE public.acad_lessons ADD CONSTRAINT acad_lessons_item_type_check
      CHECK (item_type IS NULL OR item_type IN ('video','reading','task','quiz'));
  END IF;
END $$;

-- 2. acad_quizzes.exam_kind
ALTER TABLE public.acad_quizzes ADD COLUMN IF NOT EXISTS exam_kind text NOT NULL DEFAULT 'practice';
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'acad_quizzes_exam_kind_check'
                 AND conrelid = 'public.acad_quizzes'::regclass) THEN
    ALTER TABLE public.acad_quizzes ADD CONSTRAINT acad_quizzes_exam_kind_check
      CHECK (exam_kind IN ('entry','practice','final'));
  END IF;
END $$;

-- 3. acad_courses.assessment_settings
ALTER TABLE public.acad_courses ADD COLUMN IF NOT EXISTS assessment_settings jsonb NOT NULL
  DEFAULT '{"entry_exam":false,"practice_quizzes":true,"final_exam":false,"video_checkpoints":false}'::jsonb;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'acad_courses_assessment_settings_check'
                 AND conrelid = 'public.acad_courses'::regclass) THEN
    ALTER TABLE public.acad_courses ADD CONSTRAINT acad_courses_assessment_settings_check
      CHECK (jsonb_typeof(assessment_settings) = 'object');
  END IF;
END $$;

-- 4. acad_video_checkpoints (pausas dentro del video; el video no se corta)
CREATE TABLE IF NOT EXISTS public.acad_video_checkpoints (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lesson_id     uuid NOT NULL REFERENCES public.acad_lessons(id) ON DELETE CASCADE,
  at_second     integer NOT NULL CHECK (at_second >= 0),
  kind          text NOT NULL DEFAULT 'question' CHECK (kind IN ('question','note')),
  prompt        text NOT NULL,
  options       jsonb NULL CHECK (options IS NULL OR jsonb_typeof(options) = 'array'),
  correct_index integer NULL CHECK (correct_index IS NULL OR correct_index >= 0),
  explanation   text NULL,
  is_required   boolean NOT NULL DEFAULT false,
  sort_order    integer NOT NULL DEFAULT 0,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT acad_video_checkpoints_lesson_second_key UNIQUE (lesson_id, at_second)
);
-- El UNIQUE (lesson_id, at_second) ya cubre bÃºsquedas por lesson_id (columna lÃ­der);
-- se crea el Ã­ndice explÃ­cito solicitado igualmente por consistencia con el resto de acad_*.
CREATE INDEX IF NOT EXISTS idx_acad_video_checkpoints_lesson ON public.acad_video_checkpoints (lesson_id);

DROP TRIGGER IF EXISTS trg_acad_video_checkpoints_updated ON public.acad_video_checkpoints;
CREATE TRIGGER trg_acad_video_checkpoints_updated
  BEFORE UPDATE ON public.acad_video_checkpoints
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

ALTER TABLE public.acad_video_checkpoints ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.acad_video_checkpoints FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.acad_video_checkpoints TO authenticated;

DROP POLICY IF EXISTS acad_video_checkpoints_select ON public.acad_video_checkpoints;
CREATE POLICY acad_video_checkpoints_select ON public.acad_video_checkpoints
  FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.acad_lessons l JOIN public.acad_modules m ON m.id = l.module_id
    WHERE l.id = acad_video_checkpoints.lesson_id
      AND (public.acad_can_manage_course(m.course_id) OR public.acad_can_access_course_material(m.course_id))
  ));

DROP POLICY IF EXISTS acad_video_checkpoints_insert ON public.acad_video_checkpoints;
CREATE POLICY acad_video_checkpoints_insert ON public.acad_video_checkpoints
  FOR INSERT TO authenticated
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.acad_lessons l JOIN public.acad_modules m ON m.id = l.module_id
    WHERE l.id = acad_video_checkpoints.lesson_id AND public.acad_can_manage_course(m.course_id)
  ));

DROP POLICY IF EXISTS acad_video_checkpoints_update ON public.acad_video_checkpoints;
CREATE POLICY acad_video_checkpoints_update ON public.acad_video_checkpoints
  FOR UPDATE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.acad_lessons l JOIN public.acad_modules m ON m.id = l.module_id
    WHERE l.id = acad_video_checkpoints.lesson_id AND public.acad_can_manage_course(m.course_id)
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.acad_lessons l JOIN public.acad_modules m ON m.id = l.module_id
    WHERE l.id = acad_video_checkpoints.lesson_id AND public.acad_can_manage_course(m.course_id)
  ));

DROP POLICY IF EXISTS acad_video_checkpoints_delete ON public.acad_video_checkpoints;
CREATE POLICY acad_video_checkpoints_delete ON public.acad_video_checkpoints
  FOR DELETE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.acad_lessons l JOIN public.acad_modules m ON m.id = l.module_id
    WHERE l.id = acad_video_checkpoints.lesson_id AND public.acad_can_manage_course(m.course_id)
  ));

-- 5. Solucionario de tareas
ALTER TABLE public.acad_tasks ADD COLUMN IF NOT EXISTS solution_path text NULL;
ALTER TABLE public.acad_tasks ADD COLUMN IF NOT EXISTS solution_name text NULL;
ALTER TABLE public.acad_tasks ADD COLUMN IF NOT EXISTS solution_visibility text NOT NULL DEFAULT 'after_submit';
-- Bandera pÃºblica (no revela la ruta) para que el frontend sepa si hay solucionario.
ALTER TABLE public.acad_tasks ADD COLUMN IF NOT EXISTS has_solution boolean
  GENERATED ALWAYS AS (solution_path IS NOT NULL) STORED;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'acad_tasks_solution_visibility_check'
                 AND conrelid = 'public.acad_tasks'::regclass) THEN
    ALTER TABLE public.acad_tasks ADD CONSTRAINT acad_tasks_solution_visibility_check
      CHECK (solution_visibility IN ('after_submit','after_review'));
  END IF;
END $$;

-- 5.a Ocultar solution_path / solution_name al rol authenticated (privilegio por columna).
--     Todas las lecturas actuales de acad_tasks en el frontend usan columnas explÃ­citas
--     (TASK_SELECT, embeds), por lo que siguen funcionando. Un select('*') sobre acad_tasks
--     fallarÃ¡ con "permission denied": usar lista explÃ­cita de columnas.
--     INSERT/UPDATE/DELETE no se tocan (los gestores siguen escribiendo solution_*).
REVOKE SELECT ON public.acad_tasks FROM anon, authenticated;
GRANT SELECT (id, lesson_id, title, description, due_days, created_at, updated_at,
              attachment_path, attachment_name, solution_visibility, has_solution)
  ON public.acad_tasks TO authenticated;

-- 5.b Regla Ãºnica de acceso al solucionario (gestor del curso, o alumno con entrega;
--     si after_review, la entrega debe estar revisada).
CREATE OR REPLACE FUNCTION public.acad_can_read_task_solution(p_task_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.acad_tasks t
    JOIN public.acad_lessons l ON l.id = t.lesson_id
    JOIN public.acad_modules m ON m.id = l.module_id
    WHERE t.id = p_task_id
      AND (
        public.acad_can_manage_course(m.course_id)
        OR EXISTS (
          SELECT 1 FROM public.acad_submissions s
          WHERE s.task_id = t.id
            AND s.student_id = (SELECT auth.uid())
            AND (
              t.solution_visibility = 'after_submit'
              OR s.reviewed_at IS NOT NULL
              OR s.status IN ('approved','rejected','needs_changes')
            )
        )
      )
  );
$$;
REVOKE ALL ON FUNCTION public.acad_can_read_task_solution(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.acad_can_read_task_solution(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.acad_get_task_solution(p_task_id uuid)
RETURNS TABLE (solution_path text, solution_name text)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT t.solution_path, t.solution_name
  FROM public.acad_tasks t
  WHERE t.id = p_task_id
    AND t.solution_path IS NOT NULL
    AND public.acad_can_read_task_solution(t.id);
$$;
REVOKE ALL ON FUNCTION public.acad_get_task_solution(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.acad_get_task_solution(uuid) TO authenticated;

-- 5.c Storage: la subcarpeta <courseId>/tasks/<taskId>/solution/ solo es legible por
--     gestores del curso o por el alumno que cumple la regla (misma funciÃ³n).
--     Se valida ademÃ¡s que la tarea pertenezca al curso de la carpeta raÃ­z.
CREATE OR REPLACE FUNCTION public.acad_can_read_task_solution_object(p_name text)
RETURNS boolean
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  f text[] := storage.foldername(p_name);
  uuid_re constant text := '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$';
BEGIN
  IF f[1] IS NULL OR f[3] IS NULL OR f[1] !~ uuid_re OR f[3] !~ uuid_re THEN
    RETURN false;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.acad_tasks t
    JOIN public.acad_lessons l ON l.id = t.lesson_id
    JOIN public.acad_modules m ON m.id = l.module_id
    WHERE t.id = f[3]::uuid AND m.course_id = f[1]::uuid
  ) THEN
    RETURN COALESCE(public.is_platform_admin(), false);
  END IF;
  RETURN public.acad_can_read_task_solution(f[3]::uuid);
END;
$$;
REVOKE ALL ON FUNCTION public.acad_can_read_task_solution_object(text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.acad_can_read_task_solution_object(text) TO authenticated;

DROP POLICY IF EXISTS acad_resources_auth_select ON storage.objects;
CREATE POLICY acad_resources_auth_select ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'acad_resources'
    AND (
      (SELECT public.is_platform_admin())
      OR EXISTS (
        SELECT 1
        FROM public.core_tenant_memberships tm
        JOIN public.acad_courses c ON c.tenant_id = tm.tenant_id
        WHERE tm.user_id = (SELECT auth.uid())
          AND tm.status = 'active'
          AND c.id::text = (storage.foldername(objects.name))[1]
      )
    )
    AND (
      NOT (
        COALESCE((storage.foldername(objects.name))[2] = 'tasks', false)
        AND COALESCE((storage.foldername(objects.name))[4] = 'solution', false)
      )
      OR public.acad_can_read_task_solution_object(objects.name)
    )
  );

```

