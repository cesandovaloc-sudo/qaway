-- ==============================================================================
-- [SUPERADO — NO EJECUTAR] 2026-12-08
-- Este borrador crea public.gestor_unidades, tabla ELIMINADA el 2026-12-02 por la
-- migración supabase/migrations/20261202000000_cutover_gp_sedes_drop_gestor_unidades.sql.
-- La fuente única de sedes es public.gp_sedes (+ public.gp_sede_miembros).
-- Se conserva solo como registro histórico del esquema original; ejecutarlo
-- recrearía una tabla muerta y rompería el cutover.
-- ==============================================================================
-- QAWAY LAB · GESTOR DE PROYECTOS REGIONALES 2027
-- Esquema Supabase: Catalogo de Unidades Operativas (DRE y UGEL) — HISTÓRICO
-- Fuente: C:/LEO/PERSONAL/MINEDU/REGION_UGEL.xlsx (251 filas · 26 regiones)
-- Idempotente: puede re-ejecutarse sin duplicar (on conflict id do update)
-- ==============================================================================

create table if not exists public.gestor_unidades (
  id text primary key,
  tenant_id text,
  parent_unit_id text references public.gestor_unidades(id) on delete set null,
  name text not null,
  code text not null,
  unit_type text not null default 'ugel',
  region text,
  macroregion text,
  address text,
  status text not null default 'active',
  metadata jsonb default '{}'::jsonb,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create unique index if not exists uq_gestor_unidades_code on public.gestor_unidades(code);
create index if not exists idx_gestor_unidades_region on public.gestor_unidades(region);
create index if not exists idx_gestor_unidades_type on public.gestor_unidades(unit_type);
create index if not exists idx_gestor_unidades_tenant on public.gestor_unidades(tenant_id);

-- RLS tenant-scoped. Antes existia "(tenant_id IS NULL)" como escape legacy:
-- eso permitia que cualquier tenant viera el catalogo DRE/UGEL de DIGERE.
alter table public.gestor_unidades enable row level security;
alter table public.gestor_unidades
  add column if not exists tenant_id text default (public.get_auth_tenant_id())::text;

drop policy if exists "Permitir todo en gestor_unidades" on public.gestor_unidades;
drop policy if exists "gestor_unidades_select_empresa" on public.gestor_unidades;
drop policy if exists "gestor_unidades_insert_empresa" on public.gestor_unidades;
drop policy if exists "gestor_unidades_update_empresa" on public.gestor_unidades;
drop policy if exists "gestor_unidades_delete_empresa" on public.gestor_unidades;
drop policy if exists "gestor_unidades_plataforma_all" on public.gestor_unidades;

create policy "gestor_unidades_plataforma_all" on public.gestor_unidades
  for all to authenticated
  using (public.is_platform_admin())
  with check (public.is_platform_admin());

create policy "gestor_unidades_select_empresa" on public.gestor_unidades
  for select to authenticated
  using (
    public.user_can_use_app('gestor-proyectos')
    and tenant_id = public.get_auth_tenant_id()::text
    and tenant_id ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
  );

create policy "gestor_unidades_insert_empresa" on public.gestor_unidades
  for insert to authenticated
  with check (
    public.user_can_use_app('gestor-proyectos')
    and public.user_app_role('gestor-proyectos') in ('admin', 'editor')
    and tenant_id = public.get_auth_tenant_id()::text
    and tenant_id ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
  );

create policy "gestor_unidades_update_empresa" on public.gestor_unidades
  for update to authenticated
  using (
    tenant_id = public.get_auth_tenant_id()::text
    and public.user_can_use_app('gestor-proyectos')
    and public.user_app_role('gestor-proyectos') in ('admin', 'editor')
  )
  with check (
    tenant_id = public.get_auth_tenant_id()::text
    and public.user_can_use_app('gestor-proyectos')
    and public.user_app_role('gestor-proyectos') in ('admin', 'editor')
  );

create policy "gestor_unidades_delete_empresa" on public.gestor_unidades
  for delete to authenticated
  using (
    tenant_id = public.get_auth_tenant_id()::text
    and public.user_can_use_app('gestor-proyectos')
    and public.user_app_role('gestor-proyectos') in ('admin', 'editor')
  );

-- Semilla historica: SOLO para DIGERE MINEDU. Nunca se inserta sin tenant.
-- Un tenant nuevo no puede ver estas filas aunque se re-ejecute este script.
insert into public.gestor_unidades (id, tenant_id, name, code, unit_type, region, status, metadata)
select v.id, '8bbc04cb-f030-48cc-904e-954c5b5af813'::text,
       v.name, v.code, v.unit_type, v.region, v.status, v.metadata
from (values
  ('unit-001', 'DRE AMAZONAS', 'DRE-AMAZONAS', 'dre', 'AMAZONAS', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-002', 'UGEL BAGUA', 'UGEL-BAGUA', 'ugel', 'AMAZONAS', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-003', 'UGEL BONGARÁ', 'UGEL-BONGARA', 'ugel', 'AMAZONAS', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-004', 'UGEL CHACHAPOYAS', 'UGEL-CHACHAPOYAS', 'ugel', 'AMAZONAS', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-005', 'UGEL CONDORCANQUI', 'UGEL-CONDORCANQUI', 'ugel', 'AMAZONAS', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-006', 'UGEL IBIR - IMAZA', 'UGEL-IBIR-IMAZA', 'ugel', 'AMAZONAS', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-007', 'UGEL INTERCULTURAL BILINGÜE CENEPA', 'UGEL-INTERCULTURAL-BILINGUE-CENEPA', 'ugel', 'AMAZONAS', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-008', 'UGEL INTERCULTURAL BILINGÜE RIO SANTIAGO', 'UGEL-INTERCULTURAL-BILINGUE-RIO-SANTIAGO', 'ugel', 'AMAZONAS', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-009', 'UGEL LUYA', 'UGEL-LUYA', 'ugel', 'AMAZONAS', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-010', 'UGEL RODRÍGUEZ DE MENDOZA', 'UGEL-RODRIGUEZ-DE-MENDOZA', 'ugel', 'AMAZONAS', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-011', 'UGEL UTCUBAMBA', 'UGEL-UTCUBAMBA', 'ugel', 'AMAZONAS', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-012', 'DRE ANCASH', 'DRE-ANCASH', 'dre', 'ANCASH', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-013', 'UGEL AIJA', 'UGEL-AIJA', 'ugel', 'ANCASH', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-014', 'UGEL ANTONIO RAYMONDI', 'UGEL-ANTONIO-RAYMONDI', 'ugel', 'ANCASH', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-015', 'UGEL ASUNCIÓN', 'UGEL-ASUNCION', 'ugel', 'ANCASH', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-016', 'UGEL BOLOGNESI', 'UGEL-BOLOGNESI', 'ugel', 'ANCASH', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-017', 'UGEL CARHUÁZ', 'UGEL-CARHUAZ', 'ugel', 'ANCASH', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-018', 'UGEL CARLOS FERMIN FITZCARRALD', 'UGEL-CARLOS-FERMIN-FITZCARRALD', 'ugel', 'ANCASH', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-019', 'UGEL CASMA', 'UGEL-CASMA', 'ugel', 'ANCASH', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-020', 'UGEL CORONGO', 'UGEL-CORONGO', 'ugel', 'ANCASH', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-021', 'UGEL HUARAZ', 'UGEL-HUARAZ', 'ugel', 'ANCASH', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-022', 'UGEL HUARI', 'UGEL-HUARI', 'ugel', 'ANCASH', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-023', 'UGEL HUARMEY', 'UGEL-HUARMEY', 'ugel', 'ANCASH', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-024', 'UGEL HUAYLAS', 'UGEL-HUAYLAS', 'ugel', 'ANCASH', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-025', 'UGEL MARISCAL LUZURIAGA', 'UGEL-MARISCAL-LUZURIAGA', 'ugel', 'ANCASH', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-026', 'UGEL OCROS', 'UGEL-OCROS', 'ugel', 'ANCASH', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-027', 'UGEL PALLASCA', 'UGEL-PALLASCA', 'ugel', 'ANCASH', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-028', 'UGEL POMABAMBA', 'UGEL-POMABAMBA', 'ugel', 'ANCASH', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-029', 'UGEL RECUAY', 'UGEL-RECUAY', 'ugel', 'ANCASH', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-030', 'UGEL SANTA', 'UGEL-SANTA', 'ugel', 'ANCASH', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-031', 'UGEL SIHUAS', 'UGEL-SIHUAS', 'ugel', 'ANCASH', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-032', 'UGEL YUNGAY', 'UGEL-YUNGAY', 'ugel', 'ANCASH', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-033', 'DRE APURÍMAC', 'DRE-APURIMAC', 'dre', 'APURÍMAC', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-034', 'UGEL ABANCAY', 'UGEL-ABANCAY', 'ugel', 'APURÍMAC', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-035', 'UGEL ANDAHUAYLAS', 'UGEL-ANDAHUAYLAS', 'ugel', 'APURÍMAC', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-036', 'UGEL ANTABAMBA', 'UGEL-ANTABAMBA', 'ugel', 'APURÍMAC', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-037', 'UGEL AYMARAES', 'UGEL-AYMARAES', 'ugel', 'APURÍMAC', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-038', 'UGEL CHINCHEROS', 'UGEL-CHINCHEROS', 'ugel', 'APURÍMAC', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-039', 'UGEL COTABAMBAS', 'UGEL-COTABAMBAS', 'ugel', 'APURÍMAC', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-040', 'UGEL GRAU', 'UGEL-GRAU', 'ugel', 'APURÍMAC', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-041', 'UGEL HUANCARAMA', 'UGEL-HUANCARAMA', 'ugel', 'APURÍMAC', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-042', 'GRE AREQUIPA', 'GRE-AREQUIPA', 'ugel', 'AREQUIPA', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-043', 'UGEL AREQUIPA NORTE', 'UGEL-AREQUIPA-NORTE', 'ugel', 'AREQUIPA', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-044', 'UGEL AREQUIPA SUR', 'UGEL-AREQUIPA-SUR', 'ugel', 'AREQUIPA', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-045', 'UGEL CAMANÁ', 'UGEL-CAMANA', 'ugel', 'AREQUIPA', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-046', 'UGEL CARAVELI', 'UGEL-CARAVELI', 'ugel', 'AREQUIPA', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-047', 'UGEL CASTILLA', 'UGEL-CASTILLA', 'ugel', 'AREQUIPA', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-048', 'UGEL CAYLLOMA', 'UGEL-CAYLLOMA', 'ugel', 'AREQUIPA', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-049', 'UGEL CONDESUYOS', 'UGEL-CONDESUYOS', 'ugel', 'AREQUIPA', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-050', 'UGEL ISLAY', 'UGEL-ISLAY', 'ugel', 'AREQUIPA', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-051', 'UGEL LA JOYA', 'UGEL-LA-JOYA', 'ugel', 'AREQUIPA', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-052', 'UGEL LA UNIÓN (A)', 'UGEL-LA-UNION-A', 'ugel', 'AREQUIPA', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-053', 'DRE AYACUCHO', 'DRE-AYACUCHO', 'dre', 'AYACUCHO', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-054', 'UGEL CANGALLO', 'UGEL-CANGALLO', 'ugel', 'AYACUCHO', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-055', 'UGEL HUAMANGA', 'UGEL-HUAMANGA', 'ugel', 'AYACUCHO', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-056', 'UGEL HUANCASANCOS', 'UGEL-HUANCASANCOS', 'ugel', 'AYACUCHO', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-057', 'UGEL HUANTA', 'UGEL-HUANTA', 'ugel', 'AYACUCHO', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-058', 'UGEL LA MAR', 'UGEL-LA-MAR', 'ugel', 'AYACUCHO', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-059', 'UGEL LUCANAS', 'UGEL-LUCANAS', 'ugel', 'AYACUCHO', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-060', 'UGEL PARINACOCHAS', 'UGEL-PARINACOCHAS', 'ugel', 'AYACUCHO', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-061', 'UGEL PAUCAR DE SARASARA', 'UGEL-PAUCAR-DE-SARASARA', 'ugel', 'AYACUCHO', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-062', 'UGEL SUCRE', 'UGEL-SUCRE', 'ugel', 'AYACUCHO', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-063', 'UGEL VÍCTOR FAJARDO', 'UGEL-VICTOR-FAJARDO', 'ugel', 'AYACUCHO', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-064', 'UGEL VILCASHUAMÁN', 'UGEL-VILCASHUAMAN', 'ugel', 'AYACUCHO', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-065', 'DRE CAJAMARCA', 'DRE-CAJAMARCA', 'dre', 'CAJAMARCA', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-066', 'UGEL CAJABAMBA', 'UGEL-CAJABAMBA', 'ugel', 'CAJAMARCA', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-067', 'UGEL CAJAMARCA', 'UGEL-CAJAMARCA', 'ugel', 'CAJAMARCA', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-068', 'UGEL CELENDÍN', 'UGEL-CELENDIN', 'ugel', 'CAJAMARCA', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-069', 'UGEL CHOTA', 'UGEL-CHOTA', 'ugel', 'CAJAMARCA', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-070', 'UGEL CONTUMAZÁ', 'UGEL-CONTUMAZA', 'ugel', 'CAJAMARCA', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-071', 'UGEL CUTERVO', 'UGEL-CUTERVO', 'ugel', 'CAJAMARCA', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-072', 'UGEL HUALGAYOC', 'UGEL-HUALGAYOC', 'ugel', 'CAJAMARCA', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-073', 'UGEL JAÉN', 'UGEL-JAEN', 'ugel', 'CAJAMARCA', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-074', 'UGEL SAN IGNACIO', 'UGEL-SAN-IGNACIO', 'ugel', 'CAJAMARCA', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-075', 'UGEL SAN MARCOS', 'UGEL-SAN-MARCOS', 'ugel', 'CAJAMARCA', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-076', 'UGEL SAN MIGUEL', 'UGEL-SAN-MIGUEL', 'ugel', 'CAJAMARCA', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-077', 'UGEL SAN PABLO', 'UGEL-SAN-PABLO', 'ugel', 'CAJAMARCA', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-078', 'UGEL SANTA CRUZ', 'UGEL-SANTA-CRUZ', 'ugel', 'CAJAMARCA', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-079', 'DRE CALLAO', 'DRE-CALLAO', 'dre', 'CALLAO', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-080', 'UGEL VENTANILLA', 'UGEL-VENTANILLA', 'ugel', 'CALLAO', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-081', 'DRE CUSCO', 'DRE-CUSCO', 'dre', 'CUSCO', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-082', 'UGEL ACOMAYO', 'UGEL-ACOMAYO', 'ugel', 'CUSCO', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-083', 'UGEL ANTA', 'UGEL-ANTA', 'ugel', 'CUSCO', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-084', 'UGEL CALCA', 'UGEL-CALCA', 'ugel', 'CUSCO', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-085', 'UGEL CANAS', 'UGEL-CANAS', 'ugel', 'CUSCO', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-086', 'UGEL CANCHIS', 'UGEL-CANCHIS', 'ugel', 'CUSCO', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-087', 'UGEL CHUMBIVILCAS', 'UGEL-CHUMBIVILCAS', 'ugel', 'CUSCO', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-088', 'UGEL CUSCO', 'UGEL-CUSCO', 'ugel', 'CUSCO', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-089', 'UGEL ESPINAR', 'UGEL-ESPINAR', 'ugel', 'CUSCO', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-090', 'UGEL LA CONVENCIÓN', 'UGEL-LA-CONVENCION', 'ugel', 'CUSCO', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-091', 'UGEL PARURO', 'UGEL-PARURO', 'ugel', 'CUSCO', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-092', 'UGEL PAUCARTAMBO', 'UGEL-PAUCARTAMBO', 'ugel', 'CUSCO', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-093', 'UGEL PICHARI KIMBIRI VILLA VIRGEN', 'UGEL-PICHARI-KIMBIRI-VILLA-VIRGEN', 'ugel', 'CUSCO', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-094', 'UGEL QUISPICANCHI', 'UGEL-QUISPICANCHI', 'ugel', 'CUSCO', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-095', 'UGEL URUBAMBA', 'UGEL-URUBAMBA', 'ugel', 'CUSCO', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-096', 'DRE HUANCAVELICA', 'DRE-HUANCAVELICA', 'dre', 'HUANCAVELICA', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-097', 'UGEL ACOBAMBA', 'UGEL-ACOBAMBA', 'ugel', 'HUANCAVELICA', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-098', 'UGEL ANGARAES', 'UGEL-ANGARAES', 'ugel', 'HUANCAVELICA', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-099', 'UGEL CASTROVIRREYNA', 'UGEL-CASTROVIRREYNA', 'ugel', 'HUANCAVELICA', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-100', 'UGEL CHURCAMPA', 'UGEL-CHURCAMPA', 'ugel', 'HUANCAVELICA', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-101', 'UGEL HUANCAVELICA', 'UGEL-HUANCAVELICA', 'ugel', 'HUANCAVELICA', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-102', 'UGEL HUAYTARÁ', 'UGEL-HUAYTARA', 'ugel', 'HUANCAVELICA', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-103', 'UGEL SURCUBAMBA', 'UGEL-SURCUBAMBA', 'ugel', 'HUANCAVELICA', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-104', 'UGEL TAYACAJA', 'UGEL-TAYACAJA', 'ugel', 'HUANCAVELICA', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-105', 'DRE HUÁNUCO', 'DRE-HUANUCO', 'dre', 'HUÁNUCO', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-106', 'UGEL AMBO', 'UGEL-AMBO', 'ugel', 'HUÁNUCO', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-107', 'UGEL DOS DE MAYO', 'UGEL-DOS-DE-MAYO', 'ugel', 'HUÁNUCO', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-108', 'UGEL HUACAYBAMBA', 'UGEL-HUACAYBAMBA', 'ugel', 'HUÁNUCO', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-109', 'UGEL HUAMALÍES', 'UGEL-HUAMALIES', 'ugel', 'HUÁNUCO', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-110', 'UGEL HUÁNUCO', 'UGEL-HUANUCO', 'ugel', 'HUÁNUCO', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-111', 'UGEL LAURICOCHA', 'UGEL-LAURICOCHA', 'ugel', 'HUÁNUCO', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-112', 'UGEL LEONCIO PRADO', 'UGEL-LEONCIO-PRADO', 'ugel', 'HUÁNUCO', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-113', 'UGEL MARAÑÓN', 'UGEL-MARANON', 'ugel', 'HUÁNUCO', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-114', 'UGEL PACHITEA', 'UGEL-PACHITEA', 'ugel', 'HUÁNUCO', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-115', 'UGEL PUERTO INCA', 'UGEL-PUERTO-INCA', 'ugel', 'HUÁNUCO', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-116', 'UGEL YAROWILCA', 'UGEL-YAROWILCA', 'ugel', 'HUÁNUCO', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-117', 'DRE ICA', 'DRE-ICA', 'dre', 'ICA', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-118', 'UGEL CHINCHA', 'UGEL-CHINCHA', 'ugel', 'ICA', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-119', 'UGEL ICA', 'UGEL-ICA', 'ugel', 'ICA', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-120', 'UGEL NASCA', 'UGEL-NASCA', 'ugel', 'ICA', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-121', 'UGEL PALPA', 'UGEL-PALPA', 'ugel', 'ICA', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-122', 'UGEL PISCO', 'UGEL-PISCO', 'ugel', 'ICA', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-123', 'DRE JUNÍN', 'DRE-JUNIN', 'dre', 'JUNÍN', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-124', 'UGEL CHANCHAMAYO', 'UGEL-CHANCHAMAYO', 'ugel', 'JUNÍN', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-125', 'UGEL CHUPACA', 'UGEL-CHUPACA', 'ugel', 'JUNÍN', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-126', 'UGEL CONCEPCIÓN', 'UGEL-CONCEPCION', 'ugel', 'JUNÍN', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-127', 'UGEL HUANCAYO', 'UGEL-HUANCAYO', 'ugel', 'JUNÍN', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-128', 'UGEL JAUJA', 'UGEL-JAUJA', 'ugel', 'JUNÍN', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-129', 'UGEL JUNÍN', 'UGEL-JUNIN', 'ugel', 'JUNÍN', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-130', 'UGEL PANGOA', 'UGEL-PANGOA', 'ugel', 'JUNÍN', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-131', 'UGEL PICHANAKI', 'UGEL-PICHANAKI', 'ugel', 'JUNÍN', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-132', 'UGEL RIO ENE - MANTARO', 'UGEL-RIO-ENE-MANTARO', 'ugel', 'JUNÍN', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-133', 'UGEL RIO TAMBO', 'UGEL-RIO-TAMBO', 'ugel', 'JUNÍN', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-134', 'UGEL SATIPO', 'UGEL-SATIPO', 'ugel', 'JUNÍN', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-135', 'UGEL TARMA', 'UGEL-TARMA', 'ugel', 'JUNÍN', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-136', 'UGEL YAULI', 'UGEL-YAULI', 'ugel', 'JUNÍN', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-137', 'GRE LA LIBERTAD', 'GRE-LA-LIBERTAD', 'ugel', 'LA LIBERTAD', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-138', 'UGEL 01 - EL PORVENIR', 'UGEL-01-EL-PORVENIR', 'ugel', 'LA LIBERTAD', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-139', 'UGEL 02 - LA ESPERANZA', 'UGEL-02-LA-ESPERANZA', 'ugel', 'LA LIBERTAD', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-140', 'UGEL 03 - TRUJILLO NOR OESTE', 'UGEL-03-TRUJILLO-NOR-OESTE', 'ugel', 'LA LIBERTAD', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-141', 'UGEL 04 - TRUJILLO SUR ESTE', 'UGEL-04-TRUJILLO-SUR-ESTE', 'ugel', 'LA LIBERTAD', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-142', 'UGEL ASCOPE', 'UGEL-ASCOPE', 'ugel', 'LA LIBERTAD', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-143', 'UGEL BOLIVAR', 'UGEL-BOLIVAR', 'ugel', 'LA LIBERTAD', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-144', 'UGEL CHEPÉN', 'UGEL-CHEPEN', 'ugel', 'LA LIBERTAD', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-145', 'UGEL GRAN CHIMÚ', 'UGEL-GRAN-CHIMU', 'ugel', 'LA LIBERTAD', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-146', 'UGEL JULCÁN', 'UGEL-JULCAN', 'ugel', 'LA LIBERTAD', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-147', 'UGEL OTUZCO', 'UGEL-OTUZCO', 'ugel', 'LA LIBERTAD', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-148', 'UGEL PACASMAYO', 'UGEL-PACASMAYO', 'ugel', 'LA LIBERTAD', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-149', 'UGEL PATAZ', 'UGEL-PATAZ', 'ugel', 'LA LIBERTAD', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-150', 'UGEL SÁNCHEZ CARRIÓN', 'UGEL-SANCHEZ-CARRION', 'ugel', 'LA LIBERTAD', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-151', 'UGEL SANTIAGO DE CHUCO', 'UGEL-SANTIAGO-DE-CHUCO', 'ugel', 'LA LIBERTAD', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-152', 'UGEL VIRÚ', 'UGEL-VIRU', 'ugel', 'LA LIBERTAD', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-153', 'GRE LAMBAYEQUE', 'GRE-LAMBAYEQUE', 'ugel', 'LAMBAYEQUE', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-154', 'UGEL CHICLAYO', 'UGEL-CHICLAYO', 'ugel', 'LAMBAYEQUE', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-155', 'UGEL FERREÑAFE', 'UGEL-FERRENAFE', 'ugel', 'LAMBAYEQUE', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-156', 'UGEL LAMBAYEQUE', 'UGEL-LAMBAYEQUE', 'ugel', 'LAMBAYEQUE', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-157', 'DRE LIMA METROPOLITANA', 'DRE-LIMA-METROPOLITANA', 'dre', 'LIMA METROPOLITANA', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-158', 'UGEL 01 - SAN JUAN DE MIRAFLORES', 'UGEL-01-SAN-JUAN-DE-MIRAFLORES', 'ugel', 'LIMA METROPOLITANA', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-159', 'UGEL 02 - RÍMAC', 'UGEL-02-RIMAC', 'ugel', 'LIMA METROPOLITANA', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-160', 'UGEL 03 - BREÑA', 'UGEL-03-BRENA', 'ugel', 'LIMA METROPOLITANA', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-161', 'UGEL 04 - COMAS', 'UGEL-04-COMAS', 'ugel', 'LIMA METROPOLITANA', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-162', 'UGEL 05 - SAN JUAN DE LURIGANCHO', 'UGEL-05-SAN-JUAN-DE-LURIGANCHO', 'ugel', 'LIMA METROPOLITANA', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-163', 'UGEL 06 - ATE', 'UGEL-06-ATE', 'ugel', 'LIMA METROPOLITANA', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-164', 'UGEL 07 - SAN BORJA', 'UGEL-07-SAN-BORJA', 'ugel', 'LIMA METROPOLITANA', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-165', 'DRE LIMA PROVINCIAS', 'DRE-LIMA-PROVINCIAS', 'dre', 'LIMA PROVINCIAS', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-166', 'UGEL 08 - CAÑETE', 'UGEL-08-CANETE', 'ugel', 'LIMA PROVINCIAS', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-167', 'UGEL 09 - HUAURA', 'UGEL-09-HUAURA', 'ugel', 'LIMA PROVINCIAS', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-168', 'UGEL 10 - HUARAL', 'UGEL-10-HUARAL', 'ugel', 'LIMA PROVINCIAS', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-169', 'UGEL 11 - CAJATAMBO', 'UGEL-11-CAJATAMBO', 'ugel', 'LIMA PROVINCIAS', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-170', 'UGEL 12 - CANTA', 'UGEL-12-CANTA', 'ugel', 'LIMA PROVINCIAS', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-171', 'UGEL 13 - YAUYOS', 'UGEL-13-YAUYOS', 'ugel', 'LIMA PROVINCIAS', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-172', 'UGEL 14 - OYÓN', 'UGEL-14-OYON', 'ugel', 'LIMA PROVINCIAS', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-173', 'UGEL 15 - HUAROCHIRÍ', 'UGEL-15-HUAROCHIRI', 'ugel', 'LIMA PROVINCIAS', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-174', 'UGEL 16 - BARRANCA', 'UGEL-16-BARRANCA', 'ugel', 'LIMA PROVINCIAS', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-175', 'DRE LORETO', 'DRE-LORETO', 'dre', 'LORETO', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-176', 'UGEL ALTO AMAZONAS - SAN LORENZO', 'UGEL-ALTO-AMAZONAS-SAN-LORENZO', 'ugel', 'LORETO', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-177', 'UGEL ALTO AMAZONAS - YURIMAGUAS', 'UGEL-ALTO-AMAZONAS-YURIMAGUAS', 'ugel', 'LORETO', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-178', 'UGEL LORETO - NAUTA', 'UGEL-LORETO-NAUTA', 'ugel', 'LORETO', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-179', 'UGEL MAYNAS', 'UGEL-MAYNAS', 'ugel', 'LORETO', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-180', 'UGEL PUTUMAYO', 'UGEL-PUTUMAYO', 'ugel', 'LORETO', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-181', 'UGEL RAMÓN CASTILLA - CABALLOCOCHA', 'UGEL-RAMON-CASTILLA-CABALLOCOCHA', 'ugel', 'LORETO', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-182', 'UGEL REQUENA', 'UGEL-REQUENA', 'ugel', 'LORETO', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-183', 'UGEL UCAYALI - CONTAMANA', 'UGEL-UCAYALI-CONTAMANA', 'ugel', 'LORETO', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-184', 'DRE MADRE DE DIOS', 'DRE-MADRE-DE-DIOS', 'dre', 'MADRE DE DIOS', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-185', 'RED HUEPETUHE', 'RED-HUEPETUHE', 'ugel', 'MADRE DE DIOS', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-186', 'UGEL MANU', 'UGEL-MANU', 'ugel', 'MADRE DE DIOS', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-187', 'UGEL TAHUAMANU', 'UGEL-TAHUAMANU', 'ugel', 'MADRE DE DIOS', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-188', 'UGEL TAMBOPATA', 'UGEL-TAMBOPATA', 'ugel', 'MADRE DE DIOS', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-189', 'DRE MOQUEGUA', 'DRE-MOQUEGUA', 'dre', 'MOQUEGUA', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-190', 'UGEL GENERAL SÁNCHEZ CERRO', 'UGEL-GENERAL-SANCHEZ-CERRO', 'ugel', 'MOQUEGUA', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-191', 'UGEL ILO', 'UGEL-ILO', 'ugel', 'MOQUEGUA', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-192', 'UGEL MARISCAL NIETO', 'UGEL-MARISCAL-NIETO', 'ugel', 'MOQUEGUA', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-193', 'UGEL SAN IGNACIO DE LOYOLA - ICHUÑA', 'UGEL-SAN-IGNACIO-DE-LOYOLA-ICHUNA', 'ugel', 'MOQUEGUA', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-194', 'DRE PASCO', 'DRE-PASCO', 'dre', 'PASCO', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-195', 'UGEL DANIEL ALCIDES CARRIÓN', 'UGEL-DANIEL-ALCIDES-CARRION', 'ugel', 'PASCO', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-196', 'UGEL OXAPAMPA', 'UGEL-OXAPAMPA', 'ugel', 'PASCO', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-197', 'UGEL PASCO', 'UGEL-PASCO', 'ugel', 'PASCO', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-198', 'UGEL PUERTO BERMUDEZ', 'UGEL-PUERTO-BERMUDEZ', 'ugel', 'PASCO', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-199', 'DRE PIURA', 'DRE-PIURA', 'dre', 'PIURA', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-200', 'UGEL AYABACA', 'UGEL-AYABACA', 'ugel', 'PIURA', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-201', 'UGEL CHULUCANAS', 'UGEL-CHULUCANAS', 'ugel', 'PIURA', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-202', 'UGEL HUANCABAMBA', 'UGEL-HUANCABAMBA', 'ugel', 'PIURA', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-203', 'UGEL HUARMACA', 'UGEL-HUARMACA', 'ugel', 'PIURA', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-204', 'UGEL LA UNIÓN (P)', 'UGEL-LA-UNION-P', 'ugel', 'PIURA', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-205', 'UGEL MORROPÓN', 'UGEL-MORROPON', 'ugel', 'PIURA', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-206', 'UGEL PAITA', 'UGEL-PAITA', 'ugel', 'PIURA', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-207', 'UGEL PIURA', 'UGEL-PIURA', 'ugel', 'PIURA', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-208', 'UGEL SECHURA', 'UGEL-SECHURA', 'ugel', 'PIURA', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-209', 'UGEL SULLANA', 'UGEL-SULLANA', 'ugel', 'PIURA', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-210', 'UGEL TALARA', 'UGEL-TALARA', 'ugel', 'PIURA', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-211', 'UGEL TAMBOGRANDE', 'UGEL-TAMBOGRANDE', 'ugel', 'PIURA', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-212', 'DRE PUNO', 'DRE-PUNO', 'dre', 'PUNO', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-213', 'UGEL AZÁNGARO', 'UGEL-AZANGARO', 'ugel', 'PUNO', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-214', 'UGEL CARABAYA', 'UGEL-CARABAYA', 'ugel', 'PUNO', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-215', 'UGEL CHUCUITO', 'UGEL-CHUCUITO', 'ugel', 'PUNO', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-216', 'UGEL CRUCERO', 'UGEL-CRUCERO', 'ugel', 'PUNO', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-217', 'UGEL EL COLLAO', 'UGEL-EL-COLLAO', 'ugel', 'PUNO', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-218', 'UGEL HUANCANÉ', 'UGEL-HUANCANE', 'ugel', 'PUNO', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-219', 'UGEL LAMPA', 'UGEL-LAMPA', 'ugel', 'PUNO', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-220', 'UGEL MELGAR', 'UGEL-MELGAR', 'ugel', 'PUNO', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-221', 'UGEL MOHO', 'UGEL-MOHO', 'ugel', 'PUNO', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-222', 'UGEL PUNO', 'UGEL-PUNO', 'ugel', 'PUNO', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-223', 'UGEL SAN ANTONIO DE PUTINA', 'UGEL-SAN-ANTONIO-DE-PUTINA', 'ugel', 'PUNO', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-224', 'UGEL SAN ROMÁN', 'UGEL-SAN-ROMAN', 'ugel', 'PUNO', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-225', 'UGEL SANDIA', 'UGEL-SANDIA', 'ugel', 'PUNO', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-226', 'UGEL YUNGUYO', 'UGEL-YUNGUYO', 'ugel', 'PUNO', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-227', 'DRE SAN MARTÍN', 'DRE-SAN-MARTIN', 'dre', 'SAN MARTÍN', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-228', 'UGEL BELLAVISTA', 'UGEL-BELLAVISTA', 'ugel', 'SAN MARTÍN', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-229', 'UGEL EL DORADO', 'UGEL-EL-DORADO', 'ugel', 'SAN MARTÍN', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-230', 'UGEL HUALLAGA', 'UGEL-HUALLAGA', 'ugel', 'SAN MARTÍN', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-231', 'UGEL LAMAS', 'UGEL-LAMAS', 'ugel', 'SAN MARTÍN', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-232', 'UGEL MARISCAL CÁCERES', 'UGEL-MARISCAL-CACERES', 'ugel', 'SAN MARTÍN', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-233', 'UGEL MOYOBAMBA', 'UGEL-MOYOBAMBA', 'ugel', 'SAN MARTÍN', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-234', 'UGEL PICOTA', 'UGEL-PICOTA', 'ugel', 'SAN MARTÍN', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-235', 'UGEL RIOJA', 'UGEL-RIOJA', 'ugel', 'SAN MARTÍN', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-236', 'UGEL SAN MARTÍN', 'UGEL-SAN-MARTIN', 'ugel', 'SAN MARTÍN', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-237', 'UGEL TOCACHE', 'UGEL-TOCACHE', 'ugel', 'SAN MARTÍN', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-238', 'DRE TACNA', 'DRE-TACNA', 'dre', 'TACNA', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-239', 'UGEL CANDARAVE', 'UGEL-CANDARAVE', 'ugel', 'TACNA', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-240', 'UGEL JORGE BASADRE', 'UGEL-JORGE-BASADRE', 'ugel', 'TACNA', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-241', 'UGEL TACNA', 'UGEL-TACNA', 'ugel', 'TACNA', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-242', 'UGEL TARATA', 'UGEL-TARATA', 'ugel', 'TACNA', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-243', 'DRE TUMBES', 'DRE-TUMBES', 'dre', 'TUMBES', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-244', 'UGEL CONTRALMIRANTE VILLAR', 'UGEL-CONTRALMIRANTE-VILLAR', 'ugel', 'TUMBES', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-245', 'UGEL TUMBES', 'UGEL-TUMBES', 'ugel', 'TUMBES', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-246', 'UGEL ZARUMILLA', 'UGEL-ZARUMILLA', 'ugel', 'TUMBES', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-247', 'DRE UCAYALI', 'DRE-UCAYALI', 'dre', 'UCAYALI', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-248', 'UGEL ATALAYA', 'UGEL-ATALAYA', 'ugel', 'UCAYALI', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-249', 'UGEL CORONEL PORTILLO', 'UGEL-CORONEL-PORTILLO', 'ugel', 'UCAYALI', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-250', 'UGEL PADRE ABAD', 'UGEL-PADRE-ABAD', 'ugel', 'UCAYALI', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb),
  ('unit-251', 'UGEL PURUS', 'UGEL-PURUS', 'ugel', 'UCAYALI', 'active', '{"source":"REGION_UGEL.xlsx"}'::jsonb)
) as v(id, name, code, unit_type, region, status, metadata)
on conflict (id) do update
  set name = excluded.name,
      code = excluded.code,
      unit_type = excluded.unit_type,
      region = excluded.region,
      status = excluded.status,
      metadata = excluded.metadata,
      updated_at = now();
