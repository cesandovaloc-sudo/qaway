-- ============================================================================
-- APLICADO en Supabase Central (2026-12-08) — migración `acad_notes_and_saved_paths`
-- y `acad_public_certificate_verification`.
-- ============================================================================
-- Notas privadas por lección y rutas guardadas, con RLS por estudiante.
-- Verificación pública de certificados por código, sin exponer datos internos.

create table if not exists public.acad_lesson_notes (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.users(id) on delete cascade,
  lesson_id uuid not null references public.acad_lessons(id) on delete cascade,
  content text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (student_id, lesson_id)
);

create index if not exists idx_acad_lesson_notes_student
  on public.acad_lesson_notes (student_id, lesson_id);

drop trigger if exists trg_acad_lesson_notes_updated on public.acad_lesson_notes;
create trigger trg_acad_lesson_notes_updated
  before update on public.acad_lesson_notes
  for each row execute function public.handle_updated_at();

alter table public.acad_lesson_notes enable row level security;

drop policy if exists acad_lesson_notes_own on public.acad_lesson_notes;
create policy acad_lesson_notes_own
  on public.acad_lesson_notes
  for all
  to authenticated
  using (student_id = auth.uid())
  with check (student_id = auth.uid());

grant select, insert, update, delete on public.acad_lesson_notes to authenticated;
revoke all on public.acad_lesson_notes from anon;


create table if not exists public.acad_saved_paths (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.users(id) on delete cascade,
  path_name text not null,
  created_at timestamptz not null default now(),
  unique (student_id, path_name)
);

create index if not exists idx_acad_saved_paths_student
  on public.acad_saved_paths (student_id);

alter table public.acad_saved_paths enable row level security;

drop policy if exists acad_saved_paths_own on public.acad_saved_paths;
create policy acad_saved_paths_own
  on public.acad_saved_paths
  for all
  to authenticated
  using (student_id = auth.uid())
  with check (student_id = auth.uid());

grant select, insert, update, delete on public.acad_saved_paths to authenticated;
revoke all on public.acad_saved_paths from anon;


create or replace function public.acad_verify_certificate(p_code text)
returns table (
  valid boolean,
  code text,
  student_name text,
  course_title text,
  course_duration text,
  instructor_name text,
  issued_at timestamptz
)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_norm text;
  v_id uuid;
begin
  v_norm := upper(regexp_replace(btrim(coalesce(p_code, '')), '^QWY[- ]*', ''));

  if length(v_norm) < 8 then
    return query select false, null::text, null::text, null::text, null::text, null::text, null::timestamptz;
    return;
  end if;

  select c.id
    into v_id
    from public.acad_certificates c
   where lower(c.id::text) = lower(v_norm)
      or upper(left(c.id::text, 8)) = v_norm
   order by c.issued_at desc
   limit 1;

  if v_id is null then
    return query select false, null::text, null::text, null::text, null::text, null::text, null::timestamptz;
    return;
  end if;

  return query
    select true,
           'QWY-' || upper(left(c.id::text, 8)),
           coalesce(u.full_name, 'Estudiante Qaway'),
           coalesce(co.title, 'Curso Qaway Academy'),
           co.duration,
           i.full_name,
           c.issued_at
      from public.acad_certificates c
      left join public.users u on u.id = c.student_id
      left join public.acad_courses co on co.id = c.course_id
      left join public.users i on i.id = co.instructor_id
     where c.id = v_id;
end;
$$;

revoke all on function public.acad_verify_certificate(text) from public;
grant execute on function public.acad_verify_certificate(text) to anon;
grant execute on function public.acad_verify_certificate(text) to authenticated;
grant execute on function public.acad_verify_certificate(text) to service_role;
