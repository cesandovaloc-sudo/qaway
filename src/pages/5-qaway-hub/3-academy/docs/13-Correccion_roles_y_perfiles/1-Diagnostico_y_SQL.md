# 1. Diagnóstico y Propuesta SQL — Corrección de Roles y Perfiles

**Fecha:** 2026-12-16  
**Proyecto:** Supabase Central (`qrusdsqgygfolxfrafyd`)  
**Estado:** Borrador previo a ejecución

---

## Hallazgos verificados en Supabase

1. **`public.core_tenant_memberships`**:
   - `Admin Tenant E2E` (`user_id = cbe3d363-55c2-4906-b958-41cfb1b79354`, `tenant_id = ac163520-ed4a-41ce-a7c8-6cf7fbb9fd0c`) figura con `role = 'editor'` mientras su `core_users.role = 'admin'` y `core_user_app_roles.role = 'admin'`.
   - No existe trigger anti-escalamiento en `core_tenant_memberships` para impedir que un usuario no-platform-admin asigne o revoque `role = 'admin'`.
2. **`public.acad_profiles`**:
   - Los 6 registros existentes quedaron con `role = 'student'` debido a `acad_profiles_guard()`, que solo permitía cambios a `service_role` o `acad_is_admin()` (`is_platform_admin()`).
   - Un `is_tenant_admin()` no podía actualizar el sub-rol funcional (`teacher | editor | support | student`) de miembros activos de su propio tenant.

---

## SQL Propuesto

```sql
BEGIN;

-- 1. Limpieza de datos existentes
UPDATE public.core_tenant_memberships
SET role = 'admin',
    updated_at = now()
WHERE user_id = 'cbe3d363-55c2-4906-b958-41cfb1b79354'::uuid
  AND tenant_id = 'ac163520-ed4a-41ce-a7c8-6cf7fbb9fd0c'::uuid
  AND role IS DISTINCT FROM 'admin';

UPDATE public.acad_profiles
SET role = CASE id
    WHEN 'e478979a-2c16-49a7-892c-4208b95b4031'::uuid THEN 'admin'
    WHEN 'c9e456b9-b088-4bfe-95f5-0e8365417947'::uuid THEN 'admin'
    WHEN 'cbe3d363-55c2-4906-b958-41cfb1b79354'::uuid THEN 'admin'
    WHEN '8e815f46-aef5-4b23-b7b8-1b9660ae0615'::uuid THEN 'teacher'
    WHEN '1dbd513d-7a19-4ce0-b1c1-2b6946645279'::uuid THEN 'teacher'
    WHEN 'afca6239-473a-4cb6-905c-b9ed7171b536'::uuid THEN 'student'
    ELSE role
  END,
  updated_at = now()
WHERE id IN (
  'e478979a-2c16-49a7-892c-4208b95b4031'::uuid,
  'c9e456b9-b088-4bfe-95f5-0e8365417947'::uuid,
  'cbe3d363-55c2-4906-b958-41cfb1b79354'::uuid,
  '8e815f46-aef5-4b23-b7b8-1b9660ae0615'::uuid,
  '1dbd513d-7a19-4ce0-b1c1-2b6946645279'::uuid,
  'afca6239-473a-4cb6-905c-b9ed7171b536'::uuid
);

-- 2. Trigger anti-escalamiento en core_tenant_memberships
CREATE OR REPLACE FUNCTION public.core_tenant_memberships_role_guard()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
  v_is_privileged boolean;
BEGIN
  v_is_privileged :=
    coalesce(auth.role(), '') = 'service_role'
    OR current_user IN ('postgres', 'supabase_admin')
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
$$;

DROP TRIGGER IF EXISTS trg_core_tenant_memberships_role_guard ON public.core_tenant_memberships;
CREATE TRIGGER trg_core_tenant_memberships_role_guard
  BEFORE INSERT OR UPDATE ON public.core_tenant_memberships
  FOR EACH ROW
  EXECUTE FUNCTION public.core_tenant_memberships_role_guard();

-- 3. Ajuste de acad_profiles_guard() y políticas RLS de acad_profiles
CREATE OR REPLACE FUNCTION public.acad_profiles_guard()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
  v_uid uuid := (SELECT auth.uid());
  v_is_privileged boolean;
  v_is_tenant_admin_for_member boolean;
BEGIN
  v_is_privileged :=
    coalesce(auth.role(), '') = 'service_role'
    OR current_user IN ('postgres', 'supabase_admin')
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
$$;

DROP TRIGGER IF EXISTS trg_acad_profiles_guard ON public.acad_profiles;
CREATE TRIGGER trg_acad_profiles_guard
  BEFORE INSERT OR UPDATE ON public.acad_profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.acad_profiles_guard();

DROP POLICY IF EXISTS acad_profiles_insert ON public.acad_profiles;
CREATE POLICY acad_profiles_insert ON public.acad_profiles
  FOR INSERT TO authenticated
  WITH CHECK (
    (id = (SELECT auth.uid()))
    OR coalesce(public.is_platform_admin(), false)
    OR (
      coalesce(public.is_tenant_admin(), false)
      AND public.has_active_tenant_membership(id, public.get_auth_tenant_id())
    )
  );

DROP POLICY IF EXISTS acad_profiles_update ON public.acad_profiles;
CREATE POLICY acad_profiles_update ON public.acad_profiles
  FOR UPDATE TO authenticated
  USING (
    (id = (SELECT auth.uid()))
    OR coalesce(public.is_platform_admin(), false)
    OR (
      coalesce(public.is_tenant_admin(), false)
      AND public.has_active_tenant_membership(id, public.get_auth_tenant_id())
    )
  )
  WITH CHECK (
    (id = (SELECT auth.uid()))
    OR coalesce(public.is_platform_admin(), false)
    OR (
      coalesce(public.is_tenant_admin(), false)
      AND public.has_active_tenant_membership(id, public.get_auth_tenant_id())
    )
  );

COMMIT;
```
