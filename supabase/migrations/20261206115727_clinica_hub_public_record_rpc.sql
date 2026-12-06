-- ============================================================================
-- BORRADOR SQL (NO EJECUTADO) — RPC pública `cli_get_public_record` + acceso admin Hub
-- ============================================================================
-- 1) Permite al paciente/tutor ver su expediente en solo lectura vía token sin abrir tablas a `anon`.
-- 2) Permite también a `public.is_admin()` operar sobre tablas `cli_*` cuando `app.current_tenant_id` no esté seteado.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.cli_get_public_record(p_token text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_link public.cli_links_compartidos;
  v_patient public.cli_pacientes;
  v_customer public.customers;
  v_consultations jsonb;
  v_vaccinations jsonb;
  v_allergies jsonb;
  v_prescriptions jsonb;
BEGIN
  SELECT * INTO v_link
  FROM public.cli_links_compartidos
  WHERE token = p_token
    AND is_deleted = false
    AND is_active = true
    AND (expires_at IS NULL OR expires_at > now())
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  SELECT * INTO v_patient
  FROM public.cli_pacientes
  WHERE id = v_link.paciente_id AND is_deleted = false;

  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  IF v_patient.customer_id IS NOT NULL THEN
    SELECT * INTO v_customer FROM public.customers WHERE id = v_patient.customer_id;
  END IF;

  SELECT coalesce(jsonb_agg(c ORDER BY c.created_at DESC), '[]'::jsonb) INTO v_consultations
  FROM public.cli_consultas c
  WHERE c.paciente_id = v_patient.id AND c.is_deleted = false;

  SELECT coalesce(jsonb_agg(v ORDER BY v.administered_date DESC), '[]'::jsonb) INTO v_vaccinations
  FROM public.cli_vacunas v
  WHERE v.paciente_id = v_patient.id AND v.is_deleted = false;

  SELECT coalesce(jsonb_agg(a), '[]'::jsonb) INTO v_allergies
  FROM public.cli_alergias a
  WHERE a.paciente_id = v_patient.id AND a.is_deleted = false;

  SELECT coalesce(jsonb_agg(p ORDER BY p.created_at DESC), '[]'::jsonb) INTO v_prescriptions
  FROM public.cli_recetas p
  WHERE p.paciente_id = v_patient.id AND p.is_deleted = false;

  RETURN jsonb_build_object(
    'patient', jsonb_build_object(
      'id', v_patient.id,
      'clinic_id', v_patient.empresa_id,
      'owner_id', v_patient.customer_id,
      'patient_type', v_patient.patient_type,
      'first_name', v_patient.first_name,
      'last_name', v_patient.last_name,
      'species', v_patient.species,
      'breed', v_patient.breed,
      'gender', v_patient.gender,
      'birth_date', v_patient.birth_date,
      'weight_kg', v_patient.weight_kg
    ),
    'owner', CASE WHEN v_customer.id IS NOT NULL THEN jsonb_build_object(
      'id', v_customer.id,
      'full_name', v_customer.name,
      'email', v_customer.email,
      'phone', v_customer.phone
    ) ELSE NULL END,
    'consultations', v_consultations,
    'vaccinations', v_vaccinations,
    'allergies', v_allergies,
    'prescriptions', v_prescriptions
  );
END;
$$;

REVOKE ALL ON FUNCTION public.cli_get_public_record(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.cli_get_public_record(text) TO anon, authenticated;
