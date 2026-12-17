-- [EJECUTADO Y VALIDADO — 2026-12-17] en Supabase Central (qrusdsqgygfolxfrafyd)
-- Corrige seguridad (guards, RLS de permisos, FK/membresía de staff_members),
-- migra funciones de vistas legacy a tablas core_* y elimina redundancia de acad_profiles.
-- Orden recomendado: desplegar el frontend actualizado y luego ejecutar esta migración.

BEGIN;

-- ============================================================
-- 1. Helpers: usar tablas core_* (no vistas de compatibilidad)
-- ============================================================
CREATE OR REPLACE FUNCTION public.get_auth_tenant_id()
 RETURNS uuid
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select coalesce(
    (
      select uac.active_tenant_id
      from public.core_user_active_context uac
      join public.core_tenant_memberships tm
        on tm.user_id = uac.user_id
       and tm.tenant_id = uac.active_tenant_id
       and tm.status = 'active'
      where uac.user_id = auth.uid()
      limit 1
    ),
    (
      select u.tenant_id
      from public.core_users u
      where u.id = auth.uid()
      limit 1
    )
  );
$function$;

CREATE OR REPLACE FUNCTION public.has_active_tenant_membership(p_user_id uuid, p_tenant_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select exists (
    select 1
    from public.core_tenant_memberships tm
    where tm.user_id = p_user_id
      and tm.tenant_id = p_tenant_id
      and tm.status = 'active'
  );
$function$;

CREATE OR REPLACE FUNCTION public.is_platform_admin()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select exists (
    select 1
    from public.core_users u
    where u.id = auth.uid()
      and u.role = 'admin'
      and (
        coalesce(u.is_platform_admin, false)
        or u.tenant_id is null
      )
  );
$function$;

CREATE OR REPLACE FUNCTION public.is_tenant_admin()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select exists (
    select 1
    from public.core_tenant_memberships tm
    where tm.user_id = auth.uid()
      and tm.tenant_id = public.get_auth_tenant_id()
      and tm.status = 'active'
      and tm.role = 'admin'
  )
  or exists (
    -- fallback compatibilidad
    select 1
    from public.core_users u
    where u.id = auth.uid()
      and u.role = 'admin'
      and u.tenant_id is not null
      and u.tenant_id = public.get_auth_tenant_id()
  );
$function$;

CREATE OR REPLACE FUNCTION public.is_tenant_member()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select exists (
    select 1
    from public.core_tenant_memberships tm
    where tm.user_id = auth.uid()
      and tm.tenant_id = public.get_auth_tenant_id()
      and tm.status = 'active'
      and tm.role <> 'guest'
  )
  or exists (
    -- fallback compatibilidad
    select 1
    from public.core_users u
    where u.id = auth.uid()
      and u.role <> 'guest'
      and u.tenant_id is not null
      and u.tenant_id = public.get_auth_tenant_id()
  );
$function$;

CREATE OR REPLACE FUNCTION public.acad_is_tenant_admin(p_tenant_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  SELECT COALESCE(public.is_platform_admin(), false)
    OR (
      p_tenant_id IS NOT NULL
      AND EXISTS (
        SELECT 1 FROM public.core_tenant_memberships tm
        WHERE tm.user_id = (select auth.uid())
          AND tm.tenant_id = p_tenant_id
          AND tm.status = 'active'
          AND tm.role = 'admin'
      )
    );
$function$;

CREATE OR REPLACE FUNCTION public.acad_admin_enroll_student(p_student_id uuid, p_course_id uuid)
 RETURNS public.acad_enrollments
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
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
    select 1 from public.core_tenant_memberships tm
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
$function$;

CREATE OR REPLACE FUNCTION public.acad_effective_role(p_tenant_id uuid DEFAULT NULL::uuid)
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  SELECT CASE
    WHEN public.is_platform_admin() THEN 'admin'
    WHEN EXISTS (
      SELECT 1 FROM public.core_tenant_memberships tm
      WHERE tm.user_id = auth.uid()
        AND tm.tenant_id = p_tenant_id
        AND tm.status = 'active'
        AND tm.role = 'admin'
    ) THEN 'admin'
    WHEN EXISTS (
      SELECT 1
      FROM public.core_user_app_roles uar
      JOIN public.hub_app_catalog_c ac ON ac.id = uar.app_id
      WHERE uar.user_id = auth.uid()
        AND uar.tenant_id = p_tenant_id
        AND ac.slug = 'academia'
        AND uar.role = 'editor'
    ) THEN 'editor'
    ELSE COALESCE((SELECT ap.role FROM public.acad_profiles ap WHERE ap.id = auth.uid()), 'student')
  END
$function$;

CREATE OR REPLACE FUNCTION public.acad_is_teacher_or_admin()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select public.is_platform_admin()
    or exists (
      select 1 from public.acad_profiles ap
      where ap.id = auth.uid()
        and ap.role in ('admin', 'teacher', 'editor')
    )
    or exists (
      select 1 from public.core_tenant_memberships tm
      where tm.user_id = auth.uid()
        and tm.status = 'active'
        and tm.role in ('admin', 'editor')
    );
$function$;

CREATE OR REPLACE FUNCTION public.acad_verify_certificate(p_code text)
 RETURNS TABLE(valid boolean, code text, student_name text, course_title text, course_duration text, instructor_name text, issued_at timestamp with time zone)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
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
      left join public.core_users u on u.id = c.student_id
      left join public.acad_courses co on co.id = c.course_id
      left join public.core_users i on i.id = co.instructor_id
     where c.id = v_id;
end;
$function$;

-- ============================================================
-- 2. Guards: detección real de privilegio (current_user dentro de
--    SECURITY DEFINER es el owner "postgres", no el caller)
-- ============================================================
CREATE OR REPLACE FUNCTION public.acad_profiles_guard()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_uid uuid := (SELECT auth.uid());
  v_is_privileged boolean;
  v_is_tenant_admin_for_member boolean;
BEGIN
  v_is_privileged :=
    coalesce(auth.role(), '') = 'service_role'
    OR (v_uid IS NULL AND session_user IN ('postgres', 'supabase_admin'))
    OR coalesce(public.is_platform_admin(), false);

  v_is_tenant_admin_for_member :=
    coalesce(public.is_tenant_admin(), false)
    AND NEW.id IS DISTINCT FROM v_uid
    AND public.has_active_tenant_membership(NEW.id, public.get_auth_tenant_id());

  IF TG_OP = 'INSERT' THEN
    IF NEW.role IS DISTINCT FROM 'student'
       AND NOT v_is_privileged
       AND NOT v_is_tenant_admin_for_member THEN
      NEW.role := 'student';
    END IF;
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    IF NEW.role IS DISTINCT FROM OLD.role THEN
      IF NOT v_is_privileged AND (NEW.id = v_uid OR NOT v_is_tenant_admin_for_member) THEN
        RAISE EXCEPTION 'acad_profiles: no puedes cambiar tu propio rol ni roles fuera de tu tenant'
          USING ERRCODE = '42501';
      END IF;
    END IF;
    RETURN NEW;
  END IF;

  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.core_tenant_memberships_role_guard()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_uid uuid := (SELECT auth.uid());
  v_is_privileged boolean;
BEGIN
  v_is_privileged :=
    coalesce(auth.role(), '') = 'service_role'
    OR (v_uid IS NULL AND session_user IN ('postgres', 'supabase_admin'))
    OR coalesce(public.is_platform_admin(), false);

  IF v_is_privileged THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF NEW.role = 'admin' THEN
      RAISE EXCEPTION 'core_tenant_memberships: solo platform_admin o service_role puede asignar role=admin'
        USING ERRCODE = '42501';
    END IF;
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    IF NEW.role IS DISTINCT FROM OLD.role
       AND (NEW.role = 'admin' OR OLD.role = 'admin') THEN
      RAISE EXCEPTION 'core_tenant_memberships: solo platform_admin o service_role puede asignar o revocar role=admin'
        USING ERRCODE = '42501';
    END IF;
    RETURN NEW;
  END IF;

  RETURN NEW;
END;
$function$;

REVOKE ALL ON FUNCTION public.acad_profiles_guard() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.core_tenant_memberships_role_guard() FROM PUBLIC, anon, authenticated;

-- ============================================================
-- 3. acad_role_permissions: RLS correcta y unicidad usable por ON CONFLICT
-- ============================================================
DROP INDEX IF EXISTS public.acad_role_permissions_tenant_role_perm_uidx;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'acad_role_permissions_tenant_role_perm_key'
      AND conrelid = 'public.acad_role_permissions'::regclass
  ) THEN
    ALTER TABLE public.acad_role_permissions
      ADD CONSTRAINT acad_role_permissions_tenant_role_perm_key
      UNIQUE NULLS NOT DISTINCT (tenant_id, role, permission_key);
  END IF;
END $$;

DROP POLICY IF EXISTS acad_role_permissions_select ON public.acad_role_permissions;
CREATE POLICY acad_role_permissions_select
  ON public.acad_role_permissions
  FOR SELECT
  TO authenticated
  USING (
    tenant_id IS NULL
    OR public.acad_user_in_tenant(tenant_id)
    OR public.acad_is_admin()
  );

DROP POLICY IF EXISTS acad_role_permissions_insert ON public.acad_role_permissions;
CREATE POLICY acad_role_permissions_insert
  ON public.acad_role_permissions
  FOR INSERT
  TO authenticated
  WITH CHECK (public.acad_is_tenant_admin(tenant_id));

DROP POLICY IF EXISTS acad_role_permissions_update ON public.acad_role_permissions;
CREATE POLICY acad_role_permissions_update
  ON public.acad_role_permissions
  FOR UPDATE
  TO authenticated
  USING (public.acad_is_tenant_admin(tenant_id))
  WITH CHECK (public.acad_is_tenant_admin(tenant_id));

DROP POLICY IF EXISTS acad_role_permissions_delete ON public.acad_role_permissions;
CREATE POLICY acad_role_permissions_delete
  ON public.acad_role_permissions
  FOR DELETE
  TO authenticated
  USING (public.acad_is_tenant_admin(tenant_id));

-- ============================================================
-- 4. acad_staff_members: FK a core_users y membresía obligatoria por tenant
-- ============================================================
DELETE FROM public.acad_staff_members sm
WHERE sm.tenant_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM public.core_tenant_memberships tm
    WHERE tm.user_id = sm.user_id
      AND tm.tenant_id = sm.tenant_id
      AND tm.status IN ('active', 'invited')
  );

ALTER TABLE public.acad_staff_members
  DROP CONSTRAINT IF EXISTS acad_staff_members_user_id_fkey;
ALTER TABLE public.acad_staff_members
  ADD CONSTRAINT acad_staff_members_user_id_fkey
  FOREIGN KEY (user_id) REFERENCES public.core_users(id) ON DELETE CASCADE;

DROP POLICY IF EXISTS acad_staff_members_insert ON public.acad_staff_members;
CREATE POLICY acad_staff_members_insert
  ON public.acad_staff_members
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.acad_is_admin()
    OR (
      public.acad_is_tenant_admin(tenant_id)
      AND EXISTS (
        SELECT 1 FROM public.core_tenant_memberships tm
        WHERE tm.user_id = acad_staff_members.user_id
          AND tm.tenant_id = acad_staff_members.tenant_id
          AND tm.status IN ('active', 'invited')
      )
    )
  );

DROP POLICY IF EXISTS acad_staff_members_update ON public.acad_staff_members;
CREATE POLICY acad_staff_members_update
  ON public.acad_staff_members
  FOR UPDATE
  TO authenticated
  USING (public.acad_is_admin() OR public.acad_is_tenant_admin(tenant_id))
  WITH CHECK (
    public.acad_is_admin()
    OR (
      public.acad_is_tenant_admin(tenant_id)
      AND EXISTS (
        SELECT 1 FROM public.core_tenant_memberships tm
        WHERE tm.user_id = acad_staff_members.user_id
          AND tm.tenant_id = acad_staff_members.tenant_id
          AND tm.status IN ('active', 'invited')
      )
    )
  );

-- ============================================================
-- 5. acad_profiles: eliminar columnas duplicadas (identidad en core_users,
--    función operativa en acad_staff_members). Conserva role y bio.
-- ============================================================
ALTER TABLE public.acad_profiles DROP CONSTRAINT IF EXISTS acad_profiles_cargo_check;
ALTER TABLE public.acad_profiles
  DROP COLUMN IF EXISTS cargo,
  DROP COLUMN IF EXISTS email,
  DROP COLUMN IF EXISTS full_name,
  DROP COLUMN IF EXISTS avatar_url;

COMMENT ON TABLE public.acad_profiles IS
  'Perfil extendido de Academy (1:1 con core_users): solo rol de acceso Academy y bio. Identidad (email, nombre, avatar) vive en core_users; función operativa por empresa en acad_staff_members.';
COMMENT ON COLUMN public.acad_profiles.role IS
  'Rol granular de acceso en Academy: student | teacher | editor | support | admin.';
COMMENT ON COLUMN public.acad_profiles.bio IS
  'Biografía del perfil de Academy.';

COMMIT;

-- ROLLBACK MANUAL (solo referencia; no recupera datos borrados de columnas):
-- ALTER TABLE public.acad_profiles ADD COLUMN email text, ADD COLUMN full_name text, ADD COLUMN avatar_url text;
-- ALTER TABLE public.acad_profiles ADD COLUMN cargo text NOT NULL DEFAULT 'student';
-- ALTER TABLE public.acad_profiles ADD CONSTRAINT acad_profiles_cargo_check CHECK (cargo IN ('student','teacher','staff'));
