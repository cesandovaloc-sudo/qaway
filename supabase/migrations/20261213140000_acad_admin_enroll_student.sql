-- Applied and validated in Supabase Central on 2026-12-13.
-- Result: Success. No rows returned.
create or replace function public.acad_admin_enroll_student(
  p_student_id uuid,
  p_course_id uuid
)
returns public.acad_enrollments
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_course public.acad_courses%rowtype;
  v_row public.acad_enrollments%rowtype;
begin
  select * into v_course from public.acad_courses where id = p_course_id;
  if not found then raise exception 'Curso inexistente' using errcode = 'P0002'; end if;
  if not public.acad_is_tenant_manager(v_course.tenant_id) then
    raise exception 'No autorizado para administrar este tenant' using errcode = '42501';
  end if;
  if not exists (
    select 1 from public.tenant_memberships tm
    where tm.user_id = p_student_id and tm.tenant_id is not distinct from v_course.tenant_id
      and tm.status = 'active'
  ) then raise exception 'El estudiante no pertenece al tenant del curso' using errcode = '42501'; end if;
  insert into public.acad_enrollments (tenant_id, student_id, course_id, status)
  values (v_course.tenant_id, p_student_id, p_course_id, 'active')
  on conflict (student_id, course_id) do update
    set tenant_id = excluded.tenant_id, status = 'active'
  returning * into v_row;
  return v_row;
end;
$$;
grant execute on function public.acad_admin_enroll_student(uuid, uuid) to authenticated;
