-- ============================================================================
-- APLICADO en Supabase Central (2026-12-08) — migración
-- `acad_resolve_course_access`.
-- La versión aplicada acepta inscripciones en estado `active` y `completed`.
-- ============================================================================
-- Fase 2 · RPC única de acceso para Academy
--
-- Estado actual: esta función NO existe en Supabase Central. Por eso el
-- cliente usa la alternativa aprobada sin DDL:
--
--   Promise.allSettled([
--     getEnrollment(userId, courseId),
--     checkUserSubscriptionAccess(userId, courseId),
--   ])
--
-- y `resolveUserCourseAccess` devuelve `accessType: 'unknown'` si alguna
-- comprobación falla (un fallo de red no se presenta como "sin acceso").
--
-- Cuando se apruebe la migración, esta función reemplaza las dos llamadas y
-- elimina el `p_user_id` del contrato: usa `auth.uid()` y no permite consultar
-- el acceso de terceros.
-- ============================================================================

create or replace function public.acad_resolve_course_access(p_course_id uuid)
returns table (
  has_access boolean,
  access_type text
)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_is_free boolean;
  v_enrolled boolean;
  v_subscribed boolean;
begin
  if v_uid is null then
    return query select false, 'none'::text;
    return;
  end if;

  select c.is_free
    into v_is_free
    from public.acad_courses c
   where c.id = p_course_id;

  -- Curso inexistente o no visible.
  if v_is_free is null then
    return query select false, 'none'::text;
    return;
  end if;

  if v_is_free then
    return query select true, 'free'::text;
    return;
  end if;

  select exists (
    select 1
      from public.acad_enrollments e
     where e.student_id = v_uid
       and e.course_id = p_course_id
       and e.status = 'active'
  ) into v_enrolled;

  if v_enrolled then
    return query select true, 'enrollment'::text;
    return;
  end if;

  -- check_user_course_access es SECURITY DEFINER; aquí v_uid = auth.uid().
  select public.check_user_course_access(v_uid, p_course_id)
    into v_subscribed;

  if v_subscribed then
    return query select true, 'subscription'::text;
    return;
  end if;

  return query select false, 'none'::text;
end;
$$;

revoke all on function public.acad_resolve_course_access(uuid) from public;
revoke all on function public.acad_resolve_course_access(uuid) from anon;
grant execute on function public.acad_resolve_course_access(uuid) to authenticated;

-- Cliente esperado (cuando la función exista):
--   supabase.rpc('acad_resolve_course_access', { p_course_id: courseId })
--   → [{ has_access: boolean, access_type: 'free'|'enrollment'|'subscription'|'none' }]
