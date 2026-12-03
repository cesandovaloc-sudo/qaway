-- 1) Permite leer desde public.users a integrantes vinculados al tenant vía tenant_memberships
--    (estado 'active' o 'invited' en la empresa activa del administrador).
DROP POLICY IF EXISTS "users_tenant_read" ON public.users;
CREATE POLICY "users_tenant_read" ON public.users
  FOR SELECT
  USING (
    public.is_tenant_member()
    AND (
      tenant_id = public.get_auth_tenant_id()
      OR EXISTS (
        SELECT 1
        FROM public.tenant_memberships tm
        WHERE tm.user_id = users.id
          AND tm.tenant_id = public.get_auth_tenant_id()
          AND tm.status IN ('active', 'invited')
      )
    )
  );

-- 2) Lista las invitaciones pendientes ('invited') del usuario autenticado
CREATE OR REPLACE FUNCTION public.get_my_pending_invitations()
RETURNS TABLE (
  tenant_id uuid,
  tenant_name text,
  role text,
  created_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    tm.tenant_id,
    t.name AS tenant_name,
    tm.role,
    tm.created_at
  FROM public.tenant_memberships tm
  JOIN public.tenants t ON t.id = tm.tenant_id
  WHERE tm.user_id = auth.uid()
    AND tm.status = 'invited'
    AND t.deleted_at IS NULL
  ORDER BY tm.created_at DESC;
$$;

GRANT EXECUTE ON FUNCTION public.get_my_pending_invitations() TO authenticated;

-- 3) Permite al usuario invitado aceptar ('active') o rechazar ('removed') la invitación
CREATE OR REPLACE FUNCTION public.respond_tenant_invitation(
  p_tenant_id uuid,
  p_accept boolean
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user uuid := auth.uid();
  v_updated uuid;
BEGIN
  IF v_user IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'No autenticado');
  END IF;

  IF p_accept THEN
    UPDATE public.tenant_memberships
    SET status = 'active',
        approved_by = v_user,
        updated_at = now()
    WHERE user_id = v_user
      AND tenant_id = p_tenant_id
      AND status = 'invited'
    RETURNING id INTO v_updated;

    IF v_updated IS NULL THEN
      RETURN jsonb_build_object('ok', false, 'error', 'Invitación pendiente no encontrada');
    END IF;

    RETURN jsonb_build_object('ok', true, 'status', 'active');
  ELSE
    UPDATE public.tenant_memberships
    SET status = 'removed',
        updated_at = now()
    WHERE user_id = v_user
      AND tenant_id = p_tenant_id
      AND status = 'invited'
    RETURNING id INTO v_updated;

    IF v_updated IS NULL THEN
      RETURN jsonb_build_object('ok', false, 'error', 'Invitación pendiente no encontrada');
    END IF;

    DELETE FROM public.user_app_roles
    WHERE user_id = v_user AND tenant_id = p_tenant_id;

    DELETE FROM public.gp_sede_miembros
    WHERE user_id = v_user AND empresa_id = p_tenant_id;

    RETURN jsonb_build_object('ok', true, 'status', 'removed');
  END IF;
END;
$$;

GRANT EXECUTE ON FUNCTION public.respond_tenant_invitation(uuid, boolean) TO authenticated;
