-- ============================================================================
-- APLICADO en Supabase Central (2026-12-08) — migración
-- `acad_harden_check_user_course_access`.
-- La versión aplicada añade además un bypass explícito para `service_role` y
-- cierra el sondeo anónimo (auth.uid() NULL => false).
-- ============================================================================
-- Fase 2 · Endurecimiento de public.check_user_course_access
--
-- Problema actual (definición verificada en Supabase Central):
--   * SECURITY DEFINER SIN `SET search_path` → riesgo de hijacking de
--     search_path si algún rol puede crear objetos en un esquema anterior.
--   * Acepta `p_user_id` arbitrario. Cualquier portador de la anon key puede
--     sondear si OTRO usuario tiene suscripción a un curso.
--   * `commerceBridge.ts` la invoca con la anon key, por lo que `auth.uid()`
--     es NULL y no se puede comparar con `p_user_id`.
--
-- Estrategia recomendada (requiere un cambio de cliente coordinado):
--   1. El cliente debe enviar el JWT del usuario, NO la anon key.
--   2. La función solo responde si `auth.uid() = p_user_id`, o si la llamada
--      proviene de `service_role` / admin.
--   3. Para clientes, preferir el RPC `acad_resolve_course_access`
--      (ver 03-rpc-acad-resolve-course-access.sql), que no acepta un user_id.
--
-- NO aplicar este cambio mientras `commerceBridge.ts` siga enviando la anon
-- key: la verificación de suscripción devolvería false para todos.
-- ============================================================================

create or replace function public.check_user_course_access(
  p_user_id uuid,
  p_course_id uuid
)
returns boolean
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_caller uuid := auth.uid();
  v_has_access boolean := false;
begin
  -- Solo el propio usuario, un admin o service_role pueden consultar.
  if v_caller is not null
     and v_caller <> p_user_id
     and not public.acad_is_admin()
  then
    return false;
  end if;

  select exists (
    select 1
    from public.subscriptions s
    join public.subscription_plans p on p.id = s.plan_id
    where s.user_id = p_user_id
      and s.status in ('active', 'authorized')
      and (s.current_period_end is null or s.current_period_end > now())
      and (
        p.is_all_courses = true
        or exists (
          select 1
          from public.subscription_plan_courses spc
          where spc.plan_id = p.id
            and spc.course_id = p_course_id
        )
      )
  ) into v_has_access;

  return v_has_access;
end;
$$;

-- Reducir superficie de ejecución. Ajustar según el rol real del backend.
revoke all on function public.check_user_course_access(uuid, uuid) from public;
revoke all on function public.check_user_course_access(uuid, uuid) from anon;
grant execute on function public.check_user_course_access(uuid, uuid) to authenticated;
grant execute on function public.check_user_course_access(uuid, uuid) to service_role;
