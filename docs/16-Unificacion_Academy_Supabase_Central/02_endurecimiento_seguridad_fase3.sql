-- ============================================================
-- Academy · Endurecimiento de seguridad Fase 3 (2026-12-08)
-- Cierra: escalada de rol, bypass de inscripción, fuga de
-- recursos, escritura directa de progreso/pagos, idempotencia,
-- checks e updated_at.
-- Aplicada en Supabase Central (qrusdsqgygfolxfrafyd).
-- ============================================================

-- 1) Guardia de acad_profiles: nadie se auto-asciende de rol.
create or replace function public.acad_profiles_guard()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if tg_op = 'INSERT' then
    if new.role is distinct from 'student'
       and coalesce(auth.role(), '') <> 'service_role'
       and not public.acad_is_admin() then
      new.role := 'student';
    end if;
    return new;
  end if;

  if new.role is distinct from old.role
     and coalesce(auth.role(), '') <> 'service_role'
     and not public.acad_is_admin() then
    raise exception 'acad_profiles: no puedes cambiar tu propio rol'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_acad_profiles_guard on public.acad_profiles;
create trigger trg_acad_profiles_guard
before insert or update on public.acad_profiles
for each row execute function public.acad_profiles_guard();

-- 2) Inscripción: exige pago real; p_provider_id deja de ser prueba.
create or replace function public.acad_enroll_after_payment(
  p_course_id uuid,
  p_provider text default 'manual',
  p_provider_id text default null
)
returns public.acad_enrollments
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_course public.acad_courses%rowtype;
  v_paid boolean := false;
  v_row public.acad_enrollments%rowtype;
begin
  if v_uid is null then
    raise exception 'acad_enroll_after_payment: sesión requerida' using errcode = '28000';
  end if;

  select * into v_course from public.acad_courses where id = p_course_id;
  if not found then
    raise exception 'acad_enroll_after_payment: curso inexistente' using errcode = 'P0002';
  end if;

  -- p_provider / p_provider_id se conservan por compatibilidad de firma,
  -- pero NO se usan como autorización: solo un pago aprobado lo es.
  if not (coalesce(v_course.is_free, false) or coalesce(v_course.price, 0) <= 0) then
    select exists (
      select 1
        from public.acad_payments p
       where p.student_id = v_uid
         and p.course_id = p_course_id
         and p.status in ('completed', 'approved')
    ) into v_paid;

    if not v_paid then
      raise exception 'acad_enroll_after_payment: se requiere un pago aprobado'
        using errcode = '42501';
    end if;
  end if;

  insert into public.acad_enrollments (student_id, course_id, status)
  values (v_uid, p_course_id, 'active')
  on conflict (student_id, course_id) do update set status = 'active'
  returning * into v_row;

  return v_row;
end;
$$;

revoke all on function public.acad_enroll_after_payment(uuid, text, text) from public, anon;
grant execute on function public.acad_enroll_after_payment(uuid, text, text) to authenticated;

-- 3) Helper: ¿puede el usuario ver material de este curso?
create or replace function public.acad_can_access_course_material(p_course_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
      from public.acad_courses c
     where c.id = p_course_id
       and (
         (c.status = 'published' and coalesce(c.is_free, false))
         or c.instructor_id = auth.uid()
         or public.acad_is_teacher_or_admin()
         or exists (
           select 1
             from public.acad_enrollments e
            where e.course_id = c.id
              and e.student_id = auth.uid()
              and e.status in ('active', 'completed')
         )
         or public.check_user_course_access(auth.uid(), c.id)
       )
  );
$$;

revoke all on function public.acad_can_access_course_material(uuid) from public, anon;
grant execute on function public.acad_can_access_course_material(uuid) to authenticated;

-- 4) Material: fuera USING (true); solo matrícula/suscripción/docente.
drop policy if exists acad_resources_select on public.acad_resources;
create policy acad_resources_select on public.acad_resources
for select to authenticated
using (
  coalesce(is_global, false)
  or (course_id is not null and public.acad_can_access_course_material(course_id))
  or (
    lesson_id is not null
    and exists (
      select 1
        from public.acad_lessons l
        join public.acad_modules m on m.id = l.module_id
       where l.id = acad_resources.lesson_id
         and public.acad_can_access_course_material(m.course_id)
    )
  )
);

drop policy if exists acad_quizzes_select on public.acad_quizzes;
create policy acad_quizzes_select on public.acad_quizzes
for select to authenticated
using (
  public.acad_is_teacher_or_admin()
  or exists (
    select 1
      from public.acad_lessons l
      join public.acad_modules m on m.id = l.module_id
     where l.id = acad_quizzes.lesson_id
       and public.acad_can_access_course_material(m.course_id)
  )
);

drop policy if exists acad_quiz_questions_select on public.acad_quiz_questions;
create policy acad_quiz_questions_select on public.acad_quiz_questions
for select to authenticated
using (
  public.acad_is_teacher_or_admin()
  or exists (
    select 1
      from public.acad_quizzes q
      join public.acad_lessons l on l.id = q.lesson_id
      join public.acad_modules m on m.id = l.module_id
     where q.id = acad_quiz_questions.quiz_id
       and public.acad_can_access_course_material(m.course_id)
  )
);

drop policy if exists acad_tasks_select on public.acad_tasks;
create policy acad_tasks_select on public.acad_tasks
for select to authenticated
using (
  public.acad_is_teacher_or_admin()
  or exists (
    select 1
      from public.acad_lessons l
      join public.acad_modules m on m.id = l.module_id
     where l.id = acad_tasks.lesson_id
       and public.acad_can_access_course_material(m.course_id)
  )
);

drop policy if exists acad_role_permissions_select on public.acad_role_permissions;
create policy acad_role_permissions_select on public.acad_role_permissions
for select to authenticated
using (enabled = true or public.acad_is_teacher_or_admin());

-- 5) Progreso: lectura propia; escritura solo por RPC/admin.
drop policy if exists acad_progress_own on public.acad_progress;
create policy acad_progress_select on public.acad_progress
for select to authenticated
using (student_id = auth.uid() or public.acad_is_teacher_or_admin());
create policy acad_progress_admin_all on public.acad_progress
for all to authenticated
using (public.acad_is_admin())
with check (public.acad_is_admin());

-- 6) Pagos: columnas que el contrato del frontend ya esperaba.
alter table public.acad_payments
  add column if not exists order_id uuid,
  add column if not exists proof_url text,
  add column if not exists notes text,
  add column if not exists approved_by uuid references public.users(id) on delete set null,
  add column if not exists updated_at timestamptz not null default now();

-- 7) Trigger de pagos: el precio y el estado los decide la BD.
create or replace function public.acad_payments_guard()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_price numeric;
begin
  if coalesce(auth.role(), '') = 'service_role' then
    new.updated_at := now();
    return new;
  end if;

  select coalesce(c.price, 0) into v_price
    from public.acad_courses c
   where c.id = new.course_id;

  if v_price is null then
    raise exception 'acad_payments: curso inexistente' using errcode = 'P0002';
  end if;

  if new.student_id <> auth.uid() and not public.acad_is_admin() then
    raise exception 'acad_payments: student_id no coincide con la sesión'
      using errcode = '42501';
  end if;

  new.status := 'pending';
  new.amount := v_price;
  new.currency := 'PEN';
  new.approved_by := null;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_acad_payments_guard on public.acad_payments;
create trigger trg_acad_payments_guard
before insert on public.acad_payments
for each row execute function public.acad_payments_guard();

drop policy if exists acad_payments_insert on public.acad_payments;
create policy acad_payments_insert_own_pending on public.acad_payments
for insert to authenticated
with check (student_id = auth.uid() and status = 'pending');

-- 8) Idempotencia de pagos por referencia del proveedor.
create unique index if not exists acad_payments_provider_ref_key
  on public.acad_payments (provider, provider_id)
  where provider_id is not null;

-- 9) Check constraints de integridad numérica.
alter table public.acad_courses
  drop constraint if exists acad_courses_price_check;
alter table public.acad_courses
  add constraint acad_courses_price_check check (coalesce(price, 0) >= 0);

alter table public.acad_payments
  drop constraint if exists acad_payments_amount_check,
  drop constraint if exists acad_payments_currency_check;
alter table public.acad_payments
  add constraint acad_payments_amount_check check (amount >= 0),
  add constraint acad_payments_currency_check check (currency in ('PEN', 'USD'));

alter table public.acad_progress
  drop constraint if exists acad_progress_seconds_check;
alter table public.acad_progress
  add constraint acad_progress_seconds_check
  check (seconds_watched >= 0 and total_watch_time >= 0 and last_position >= 0);

alter table public.acad_quizzes
  drop constraint if exists acad_quizzes_passing_score_check;
alter table public.acad_quizzes
  add constraint acad_quizzes_passing_score_check check (passing_score between 0 and 100);

alter table public.acad_quiz_attempts
  drop constraint if exists acad_quiz_attempts_score_check;
alter table public.acad_quiz_attempts
  add constraint acad_quiz_attempts_score_check check (score between 0 and 100);

alter table public.acad_quiz_questions
  drop constraint if exists acad_quiz_questions_correct_index_check;
alter table public.acad_quiz_questions
  add constraint acad_quiz_questions_correct_index_check check (correct_index >= 0);

alter table public.orders
  drop constraint if exists orders_total_check;
alter table public.orders
  add constraint orders_total_check check (total >= 0);

-- 10) updated_at + trigger en las tablas operativas que faltaban.
do $$
declare
  t text;
  tablas text[] := array[
    'acad_activity_logs', 'acad_certificates', 'acad_enrollments',
    'acad_notifications', 'acad_payments', 'acad_quiz_attempts',
    'acad_quiz_questions', 'acad_resources', 'acad_saved_paths',
    'acad_submissions', 'acad_tasks'
  ];
begin
  foreach t in array tablas loop
    execute format(
      'alter table public.%I add column if not exists updated_at timestamptz not null default now()',
      t
    );
    execute format('drop trigger if exists trg_%s_updated on public.%I', t, t);
    execute format(
      'create trigger trg_%s_updated before update on public.%I for each row execute function public.handle_updated_at()',
      t, t
    );
  end loop;
end $$;
