-- [EJECUTADO Y VALIDADO] 2026-12-14 en Supabase Central. Resultado: Success. No rows returned.
-- Migración acreditada en: supabase/migrations/20261214113200_acad_quizzes_tasks_tenant_rls.sql
-- Propósito:
--   1. Actualizar public.acad_is_teacher_or_admin() para reconocer membresías activas de tenant
--      con rol 'admin' o 'editor' (docente), no solo acad_profiles.role.
--   2. Asegurar políticas de escritura multi-tenant en acad_quizzes, acad_quiz_questions y acad_tasks
--      usando public.acad_can_manage_course(m.course_id) (instructor del curso, admin del tenant o admin plataforma).

create or replace function public.acad_is_teacher_or_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select public.is_platform_admin()
    or exists (
      select 1 from public.acad_profiles ap
      where ap.id = auth.uid()
        and ap.role in ('admin', 'teacher', 'editor')
    )
    or exists (
      select 1 from public.tenant_memberships tm
      where tm.user_id = auth.uid()
        and tm.status = 'active'
        and tm.role in ('admin', 'editor')
    );
$$;

drop policy if exists acad_quizzes_manage_tenant on public.acad_quizzes;
create policy acad_quizzes_manage_tenant on public.acad_quizzes
for all to authenticated
using (
  exists (
    select 1
    from public.acad_lessons l
    join public.acad_modules m on m.id = l.module_id
    where l.id = acad_quizzes.lesson_id
      and public.acad_can_manage_course(m.course_id)
  )
)
with check (
  exists (
    select 1
    from public.acad_lessons l
    join public.acad_modules m on m.id = l.module_id
    where l.id = acad_quizzes.lesson_id
      and public.acad_can_manage_course(m.course_id)
  )
);

drop policy if exists acad_quiz_questions_manage_tenant on public.acad_quiz_questions;
create policy acad_quiz_questions_manage_tenant on public.acad_quiz_questions
for all to authenticated
using (
  exists (
    select 1
    from public.acad_quizzes q
    join public.acad_lessons l on l.id = q.lesson_id
    join public.acad_modules m on m.id = l.module_id
    where q.id = acad_quiz_questions.quiz_id
      and public.acad_can_manage_course(m.course_id)
  )
)
with check (
  exists (
    select 1
    from public.acad_quizzes q
    join public.acad_lessons l on l.id = q.lesson_id
    join public.acad_modules m on m.id = l.module_id
    where q.id = acad_quiz_questions.quiz_id
      and public.acad_can_manage_course(m.course_id)
  )
);

drop policy if exists acad_tasks_manage_tenant on public.acad_tasks;
create policy acad_tasks_manage_tenant on public.acad_tasks
for all to authenticated
using (
  exists (
    select 1
    from public.acad_lessons l
    join public.acad_modules m on m.id = l.module_id
    where l.id = acad_tasks.lesson_id
      and public.acad_can_manage_course(m.course_id)
  )
)
with check (
  exists (
    select 1
    from public.acad_lessons l
    join public.acad_modules m on m.id = l.module_id
    where l.id = acad_tasks.lesson_id
      and public.acad_can_manage_course(m.course_id)
  )
);
