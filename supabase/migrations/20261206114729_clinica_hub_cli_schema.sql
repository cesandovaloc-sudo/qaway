-- ============================================================================
-- BORRADOR SQL (NO EJECUTADO) — Esquema Clínica Hub (prefijo `cli_`)
-- ============================================================================
-- Alcance: Integración en Supabase compartido de `1-qawaylab-web`.
-- Reutiliza `public.tenants(id)` (`empresa_id`) y `public.customers(id)` (`customer_id`).
-- Cero acceso directo para `anon`. Expediente público solo vía `cli_get_public_record(p_token)`.
-- Regla: NO mover a `supabase/migrations/` hasta ejecutar y validar en BD.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.cli_set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

-- 1. Configuración clínica por empresa (tenant)
CREATE TABLE IF NOT EXISTS public.cli_configuracion (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  clinic_type text NOT NULL DEFAULT 'veterinary' CHECK (clinic_type IN ('human', 'veterinary')),
  timezone text NOT NULL DEFAULT 'America/Lima',
  branding jsonb NOT NULL DEFAULT '{}'::jsonb,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_deleted boolean NOT NULL DEFAULT false,
  created_by uuid REFERENCES auth.users(id),
  updated_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_cli_configuracion_empresa
  ON public.cli_configuracion(empresa_id) WHERE is_deleted = false;

-- 2. Pacientes (humano o mascota) vinculados a cliente global (`public.customers`)
CREATE TABLE IF NOT EXISTS public.cli_pacientes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  customer_id uuid REFERENCES public.customers(id) ON DELETE SET NULL,
  patient_type text NOT NULL CHECK (patient_type IN ('human', 'animal')),
  first_name text NOT NULL,
  last_name text,
  species text,
  breed text,
  gender text,
  birth_date date,
  weight_kg numeric(8,2),
  microchip_number text,
  document_id text,
  notes text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_deleted boolean NOT NULL DEFAULT false,
  created_by uuid REFERENCES auth.users(id),
  updated_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_cli_pacientes_empresa ON public.cli_pacientes(empresa_id);
CREATE INDEX IF NOT EXISTS idx_cli_pacientes_customer ON public.cli_pacientes(customer_id);

-- 3. Consultas SOAP
CREATE TABLE IF NOT EXISTS public.cli_consultas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  paciente_id uuid NOT NULL REFERENCES public.cli_pacientes(id) ON DELETE CASCADE,
  doctor_id uuid REFERENCES auth.users(id),
  subjective text,
  objective text,
  assessment text,
  plan text,
  weight_kg numeric(8,2),
  temperature numeric(5,2),
  heart_rate integer,
  respiratory_rate integer,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_deleted boolean NOT NULL DEFAULT false,
  created_by uuid REFERENCES auth.users(id),
  updated_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_cli_consultas_empresa_paciente ON public.cli_consultas(empresa_id, paciente_id);

-- 4. Diagnósticos
CREATE TABLE IF NOT EXISTS public.cli_diagnosticos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  consulta_id uuid NOT NULL REFERENCES public.cli_consultas(id) ON DELETE CASCADE,
  code text,
  description text NOT NULL,
  is_primary boolean NOT NULL DEFAULT false,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_deleted boolean NOT NULL DEFAULT false,
  created_by uuid REFERENCES auth.users(id),
  updated_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_cli_diagnosticos_empresa ON public.cli_diagnosticos(empresa_id, consulta_id);

-- 5. Recetas
CREATE TABLE IF NOT EXISTS public.cli_recetas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  paciente_id uuid NOT NULL REFERENCES public.cli_pacientes(id) ON DELETE CASCADE,
  consulta_id uuid REFERENCES public.cli_consultas(id) ON DELETE SET NULL,
  medication_name text NOT NULL,
  dosage text,
  frequency text,
  duration text,
  instructions text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_deleted boolean NOT NULL DEFAULT false,
  created_by uuid REFERENCES auth.users(id),
  updated_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_cli_recetas_empresa_paciente ON public.cli_recetas(empresa_id, paciente_id);

-- 6. Vacunas
CREATE TABLE IF NOT EXISTS public.cli_vacunas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  paciente_id uuid NOT NULL REFERENCES public.cli_pacientes(id) ON DELETE CASCADE,
  vaccine_name text NOT NULL,
  batch_number text,
  administered_date date NOT NULL,
  next_due_date date,
  notes text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_deleted boolean NOT NULL DEFAULT false,
  created_by uuid REFERENCES auth.users(id),
  updated_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_cli_vacunas_empresa_paciente ON public.cli_vacunas(empresa_id, paciente_id);

-- 7. Alergias
CREATE TABLE IF NOT EXISTS public.cli_alergias (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  paciente_id uuid NOT NULL REFERENCES public.cli_pacientes(id) ON DELETE CASCADE,
  allergen text NOT NULL,
  reaction_description text,
  severity text NOT NULL DEFAULT 'moderate' CHECK (severity IN ('mild', 'moderate', 'severe', 'life-threatening')),
  notes text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_deleted boolean NOT NULL DEFAULT false,
  created_by uuid REFERENCES auth.users(id),
  updated_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_cli_alergias_empresa_paciente ON public.cli_alergias(empresa_id, paciente_id);

-- 8. Documentos médicos
CREATE TABLE IF NOT EXISTS public.cli_documentos_medicos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  paciente_id uuid NOT NULL REFERENCES public.cli_pacientes(id) ON DELETE CASCADE,
  title text NOT NULL,
  file_url text NOT NULL,
  mime_type text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_deleted boolean NOT NULL DEFAULT false,
  created_by uuid REFERENCES auth.users(id),
  updated_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_cli_documentos_empresa_paciente ON public.cli_documentos_medicos(empresa_id, paciente_id);

-- 9. Recordatorios clínicos (candidato a servicio transversal de notificaciones del Hub)
CREATE TABLE IF NOT EXISTS public.cli_recordatorios (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  paciente_id uuid NOT NULL REFERENCES public.cli_pacientes(id) ON DELETE CASCADE,
  customer_id uuid REFERENCES public.customers(id) ON DELETE SET NULL,
  rtype text NOT NULL CHECK (rtype IN ('vaccine', 'follow_up', 'medication', 'visit')),
  title text NOT NULL,
  message text,
  send_at timestamptz NOT NULL,
  channel text NOT NULL CHECK (channel IN ('email', 'whatsapp')),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'failed')),
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_deleted boolean NOT NULL DEFAULT false,
  created_by uuid REFERENCES auth.users(id),
  updated_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_cli_recordatorios_empresa_status ON public.cli_recordatorios(empresa_id, status, send_at);

-- 10. Links compartidos (solo lectura vía RPC, nunca por consulta directa anon)
CREATE TABLE IF NOT EXISTS public.cli_links_compartidos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  paciente_id uuid NOT NULL REFERENCES public.cli_pacientes(id) ON DELETE CASCADE,
  token text NOT NULL,
  expires_at timestamptz,
  is_active boolean NOT NULL DEFAULT true,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_deleted boolean NOT NULL DEFAULT false,
  created_by uuid REFERENCES auth.users(id),
  updated_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_cli_links_token ON public.cli_links_compartidos(token) WHERE is_deleted = false;

-- ============================================================================
-- Triggers updated_at y RLS estricto (TO authenticated; cero acceso a anon)
-- ============================================================================
DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'cli_configuracion',
    'cli_pacientes',
    'cli_consultas',
    'cli_diagnosticos',
    'cli_recetas',
    'cli_vacunas',
    'cli_alergias',
    'cli_documentos_medicos',
    'cli_recordatorios',
    'cli_links_compartidos'
  ] LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%s_updated_at ON public.%I;', t, t);
    EXECUTE format('CREATE TRIGGER trg_%s_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.cli_set_updated_at();', t, t);
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', t);
    EXECUTE format('REVOKE ALL ON public.%I FROM anon;', t);
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I;', t || '_tenant_select', t);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR SELECT TO authenticated USING (empresa_id = public.get_current_tenant_id() AND is_deleted = false);', t || '_tenant_select', t);
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I;', t || '_tenant_insert', t);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR INSERT TO authenticated WITH CHECK (empresa_id = public.get_current_tenant_id());', t || '_tenant_insert', t);
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I;', t || '_tenant_update', t);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR UPDATE TO authenticated USING (empresa_id = public.get_current_tenant_id()) WITH CHECK (empresa_id = public.get_current_tenant_id());', t || '_tenant_update', t);
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I;', t || '_tenant_delete', t);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR DELETE TO authenticated USING (empresa_id = public.get_current_tenant_id());', t || '_tenant_delete', t);
  END LOOP;
END $$;
