-- ============================================================================
-- [EJECUTADO Y VALIDADO EN BASE] el 2026-12-14 — "Success. No rows returned"
-- BORRADOR SQL (NO EJECUTADO) — Clínica vanguardia, fase 1 de datos
-- App: 6-clinicas · Nivel: BD compartida del Hub (1-qawaylab-web)
-- Fecha: 2026-12-14
-- Regla: no mover a supabase/migrations/ hasta ejecutar y validar.
--        Al validar: marcar [EJECUTADO Y VALIDADO] en 3-Cambios_y_validacion.md.
-- ============================================================================
-- Debe leerse junto con 1-Diagnostico.md (errores E-02, E-07, E-09, E-11) y
-- 2-Plan_de_accion.md (fases 1, 3, 4, 5 y 6).
-- No toca tablas de Inventario ni de Citas salvo LECTURA y RPC. No renombra nada.
-- ============================================================================

begin;

-- ────────────────────────────────────────────────────────────────────────────
-- PASO 0 · Verificación previa (ejecutar solo el SELECT y revisar el resultado)
-- ────────────────────────────────────────────────────────────────────────────
-- select table_name from information_schema.tables
--  where table_schema = 'public' and table_name like 'cli_%' order by 1;
-- select slug from public.app_catalog order by 1;
-- select business_id from public.cli_configuracion where is_deleted = false;

-- ────────────────────────────────────────────────────────────────────────────
-- PASO 1 · Catálogo de apps (E-02)
-- ────────────────────────────────────────────────────────────────────────────
insert into public.app_catalog (slug, name)
values ('clinica', 'Clínica')
on conflict (slug) do nothing;

-- ────────────────────────────────────────────────────────────────────────────
-- PASO 2 · Corregir RLS: get_current_tenant_id() → get_auth_tenant_id() (E-07)
-- Solo si las tablas cli_* ya existen. Recrea las 4 políticas por tabla.
-- ────────────────────────────────────────────────────────────────────────────
do $$
declare
  t text;
begin
  foreach t in array array[
    'cli_configuracion', 'cli_pacientes', 'cli_consultas', 'cli_diagnosticos',
    'cli_recetas', 'cli_vacunas', 'cli_alergias', 'cli_documentos_medicos',
    'cli_recordatorios', 'cli_links_compartidos'
  ] loop
    if to_regclass('public.' || t) is null then
      continue;
    end if;
    execute format('drop policy if exists %I on public.%I;', t || '_tenant_select', t);
    execute format('create policy %I on public.%I for select to authenticated using (empresa_id = public.get_auth_tenant_id() and is_deleted = false);', t || '_tenant_select', t);
    execute format('drop policy if exists %I on public.%I;', t || '_tenant_insert', t);
    execute format('create policy %I on public.%I for insert to authenticated with check (empresa_id = public.get_auth_tenant_id());', t || '_tenant_insert', t);
    execute format('drop policy if exists %I on public.%I;', t || '_tenant_update', t);
    execute format('create policy %I on public.%I for update to authenticated using (empresa_id = public.get_auth_tenant_id()) with check (empresa_id = public.get_auth_tenant_id());', t || '_tenant_update', t);
    execute format('drop policy if exists %I on public.%I;', t || '_tenant_delete', t);
    execute format('create policy %I on public.%I for delete to authenticated using (empresa_id = public.get_auth_tenant_id());', t || '_tenant_delete', t);
  end loop;
end
$$;

-- ────────────────────────────────────────────────────────────────────────────
-- PASO 3 · Columnas estándar que faltan en cli_configuracion
-- ────────────────────────────────────────────────────────────────────────────
alter table public.cli_configuracion
  add column if not exists business_id uuid references public.agen_negocios (id) on delete set null,
  add column if not exists parent_tenant_id uuid references public.core_tenants (id) on delete set null;
-- business_id: enlace con la app Citas (una clínica = un business).
-- parent_tenant_id: empresa dueña de la clínica, para el caso "app vendida sola".

-- ────────────────────────────────────────────────────────────────────────────
-- PASO 4 · Catálogos (patrón <app>_<entidad>_c)
-- ────────────────────────────────────────────────────────────────────────────

create table if not exists public.cli_especies_c (
  id          uuid primary key default gen_random_uuid(),
  empresa_id  uuid not null references public.core_tenants (id) on delete cascade,
  nombre      text not null,
  codigo      text not null,
  activo      boolean not null default true,
  orden       integer not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint cli_especies_c_codigo_unique unique (empresa_id, codigo)
);

create table if not exists public.cli_servicios_c (
  id              uuid primary key default gen_random_uuid(),
  empresa_id      uuid not null references public.core_tenants (id) on delete cascade,
  nombre          text not null,
  codigo          text not null,
  duracion_min    integer not null default 30 check (duracion_min between 5 and 480),
  inv_product_id  uuid references public.inv_products (id) on delete set null,
  activo          boolean not null default true,
  orden           integer not null default 0,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  constraint cli_servicios_c_codigo_unique unique (empresa_id, codigo)
);
-- inv_product_id: el precio lo pone Inventario (`inv_products.price`). La
-- clínica no guarda precio propio para no tener dos precios del mismo servicio.

create table if not exists public.cli_vacunas_c (
  id          uuid primary key default gen_random_uuid(),
  empresa_id  uuid not null references public.core_tenants (id) on delete cascade,
  nombre      text not null,
  codigo      text not null,
  especie_id  uuid references public.cli_especies_c (id) on delete set null,
  refuerzo_dias integer check (refuerzo_dias is null or refuerzo_dias >= 0),
  activo      boolean not null default true,
  orden       integer not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint cli_vacunas_c_codigo_unique unique (empresa_id, codigo)
);

-- ────────────────────────────────────────────────────────────────────────────
-- PASO 5 · Contactos del dueño distintos a customers (tabla nueva, no maestra)
-- ────────────────────────────────────────────────────────────────────────────
create table if not exists public.cli_contactos (
  id           uuid primary key default gen_random_uuid(),
  empresa_id   uuid not null references public.core_tenants (id) on delete cascade,
  customer_id  uuid references public.hub_customers (id) on delete set null,
  nombre       text not null,
  telefono     text,
  email        text,
  canal        text not null default 'whatsapp' check (canal in ('whatsapp', 'email', 'telefono', 'presencial')),
  notas        text,
  metadata     jsonb not null default '{}'::jsonb,
  is_deleted   boolean not null default false,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index if not exists idx_cli_contactos_empresa on public.cli_contactos (empresa_id);

-- ────────────────────────────────────────────────────────────────────────────
-- PASO 6 · Citas: enlace con la app Citas (bookings) sin copiar su esquema
-- ────────────────────────────────────────────────────────────────────────────
create table if not exists public.cli_citas (
  id             uuid primary key default gen_random_uuid(),
  empresa_id     uuid not null references public.core_tenants (id) on delete cascade,
  booking_id     uuid not null references public.agen_citas (id) on delete cascade,
  paciente_id    uuid references public.cli_pacientes (id) on delete set null,
  customer_id    uuid references public.hub_customers (id) on delete set null,
  servicio_id    uuid references public.cli_servicios_c (id) on delete set null,
  consulta_id    uuid references public.cli_consultas (id) on delete set null,
  estado         text not null default 'programada'
                 check (estado in ('programada', 'confirmada', 'atendida', 'no_asistio', 'cancelada')),
  origen         text not null default 'panel'
                 check (origen in ('panel', 'web', 'whatsapp', 'telefono')),
  metadata       jsonb not null default '{}'::jsonb,
  is_deleted     boolean not null default false,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  constraint cli_citas_booking_unique unique (booking_id)
);
create index if not exists idx_cli_citas_empresa_fecha on public.cli_citas (empresa_id, created_at);
create index if not exists idx_cli_citas_paciente on public.cli_citas (paciente_id);

-- ────────────────────────────────────────────────────────────────────────────
-- PASO 7 · Insumos por consulta (puente con Inventario) y cobro
-- ────────────────────────────────────────────────────────────────────────────
create table if not exists public.cli_consulta_insumos (
  id             uuid primary key default gen_random_uuid(),
  empresa_id     uuid not null references public.core_tenants (id) on delete cascade,
  consulta_id    uuid not null references public.cli_consultas (id) on delete cascade,
  inv_product_id uuid not null references public.inv_products (id) on delete restrict,
  cantidad       numeric(12,3) not null check (cantidad > 0),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index if not exists idx_cli_consulta_insumos_consulta on public.cli_consulta_insumos (consulta_id);

alter table public.cli_consultas
  add column if not exists sale_id uuid references public.sales (id) on delete set null;
-- sale_id: la consulta cobrada apunta a la venta de Inventario. La clínica no
-- guarda totales: los lee de sales.

-- ────────────────────────────────────────────────────────────────────────────
-- PASO 8 · Trigger updated_at (regla R-10) y RLS (cero anon, TO authenticated)
-- ────────────────────────────────────────────────────────────────────────────
do $$
declare
  t text;
begin
  foreach t in array array[
    'cli_especies_c', 'cli_servicios_c', 'cli_vacunas_c',
    'cli_contactos', 'cli_citas', 'cli_consulta_insumos'
  ] loop
    execute format('drop trigger if exists trg_%s_updated_at on public.%I;', t, t);
    execute format('create trigger trg_%s_updated_at before update on public.%I for each row execute function public.cli_set_updated_at();', t, t);
    execute format('alter table public.%I enable row level security;', t);
    execute format('revoke all on public.%I from anon;', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated;', t);
    execute format('drop policy if exists %I on public.%I;', t || '_tenant_select', t);
    execute format('create policy %I on public.%I for select to authenticated using (empresa_id = public.get_auth_tenant_id());', t || '_tenant_select', t);
    execute format('drop policy if exists %I on public.%I;', t || '_tenant_insert', t);
    execute format('create policy %I on public.%I for insert to authenticated with check (empresa_id = public.get_auth_tenant_id());', t || '_tenant_insert', t);
    execute format('drop policy if exists %I on public.%I;', t || '_tenant_update', t);
    execute format('create policy %I on public.%I for update to authenticated using (empresa_id = public.get_auth_tenant_id()) with check (empresa_id = public.get_auth_tenant_id());', t || '_tenant_update', t);
    execute format('drop policy if exists %I on public.%I;', t || '_tenant_delete', t);
    execute format('create policy %I on public.%I for delete to authenticated using (empresa_id = public.get_auth_tenant_id());', t || '_tenant_delete', t);
  end loop;
end
$$;

-- Catálogos: lectura solo de activos para el panel; escritura por la misma empresa.
drop policy if exists cli_especies_c_select on public.cli_especies_c;
create policy cli_especies_c_select on public.cli_especies_c
  for select to authenticated
  using (empresa_id = public.get_auth_tenant_id() and activo = true);

-- ────────────────────────────────────────────────────────────────────────────
-- PASO 9 · RPC SECURITY DEFINER con candados (R-06)
--         La empresa la decide la BD, nunca el parámetro.
-- ────────────────────────────────────────────────────────────────────────────

-- 9.1 Resolver el business de Citas de la clínica del usuario (lo crea si falta)
create or replace function public.cli_asegurar_business()
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_tenant uuid := public.get_auth_tenant_id();
  v_business uuid;
  v_nombre text;
  v_slug text;
begin
  if v_tenant is null then
    raise exception 'cli_asegurar_business: sesión sin empresa' using errcode = '42501';
  end if;

  select business_id into v_business
  from public.cli_configuracion
  where empresa_id = v_tenant and is_deleted = false;

  if v_business is not null then
    return v_business;
  end if;

  select name, slug into v_nombre, v_slug from public.core_tenants where id = v_tenant;
  v_slug := coalesce(v_slug, v_tenant::text);

  insert into public.agen_negocios (tenant_id, name, slug, timezone)
  values (v_tenant, coalesce(v_nombre, 'Clínica'), 'cli-' || v_slug, 'America/Lima')
  on conflict (slug) do update set name = excluded.name
  returning id into v_business;

  insert into public.cli_configuracion (empresa_id, business_id)
  values (v_tenant, v_business)
  on conflict (empresa_id) do update set business_id = excluded.business_id;

  return v_business;
end;
$$;
revoke all on function public.cli_asegurar_business() from public, anon;
grant execute on function public.cli_asegurar_business() to authenticated;

-- 9.2 Agendar cita desde el panel o desde la web del cliente
create or replace function public.cli_agendar_cita(
  p_paciente_id uuid,
  p_servicio_id uuid,
  p_inicio      timestamptz,
  p_origen      text default 'panel'
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_tenant   uuid := public.get_auth_tenant_id();
  v_business uuid;
  v_event    uuid;
  v_servicio uuid;
  v_fin      timestamptz;
  v_dur      integer := 30;
  v_booking  uuid;
  v_cita     uuid;
  v_customer uuid;
begin
  if v_tenant is null then
    raise exception 'cli_agendar_cita: sesión sin empresa' using errcode = '42501';
  end if;
  if p_origen not in ('panel', 'web', 'whatsapp', 'telefono') then
    raise exception 'cli_agendar_cita: origen inválido' using errcode = '22023';
  end if;

  perform 1 from public.cli_pacientes
   where id = p_paciente_id and empresa_id = v_tenant and is_deleted = false;
  if not found then
    raise exception 'cli_agendar_cita: paciente ajeno o inexistente' using errcode = '42501';
  end if;

  select customer_id into v_customer from public.cli_pacientes
   where id = p_paciente_id and empresa_id = v_tenant;

  select id, duracion_min into v_servicio, v_dur
  from public.cli_servicios_c
  where id = p_servicio_id and empresa_id = v_tenant and activo = true
  for share;
  if v_servicio is null then
    raise exception 'cli_agendar_cita: servicio ajeno o inactivo' using errcode = '42501';
  end if;

  v_business := public.cli_asegurar_business();
  v_fin := p_inicio + make_interval(mins => v_dur);

  insert into public.agen_citas (
    business_id, event_type_id, customer_name, customer_email, customer_phone,
    start_at, end_at, status, payment_status
  )
  select v_business, v_servicio, p.first_name || ' ' || coalesce(p.last_name, ''),
         coalesce(nullif(c.email, ''), 'sin-email@clinica.local'),
         coalesce(nullif(c.phone, ''), '000000000'),
         p_inicio, v_fin, 'confirmed', 'pending'
    from public.cli_pacientes p
    left join public.hub_customers c on c.id = p.customer_id
   where p.id = p_paciente_id and p.empresa_id = v_tenant
  returning id into v_booking;

  if v_booking is null then
    raise exception 'cli_agendar_cita: no se pudo crear la reserva' using errcode = 'P0001';
  end if;

  insert into public.cli_citas (empresa_id, booking_id, paciente_id, customer_id, servicio_id, estado, origen)
  values (v_tenant, v_booking, p_paciente_id, v_customer, p_servicio_id, 'confirmada', p_origen)
  returning id into v_cita;

  return v_cita;
end;
$$;
revoke all on function public.cli_agendar_cita(uuid, uuid, timestamptz, text) from public, anon;
grant execute on function public.cli_agendar_cita(uuid, uuid, timestamptz, text) to authenticated;

-- 9.3 Cobrar una consulta con productos de Inventario (idempotente por consulta)
create or replace function public.cli_cobrar_consulta(
  p_consulta_id uuid,
  p_items       jsonb,   -- [{ "inv_product_id": uuid, "cantidad": 1 }]
  p_method      text default 'efectivo'
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_tenant   uuid := public.get_auth_tenant_id();
  v_customer uuid;
  v_sale     uuid;
  v_item     jsonb;
  v_prod     record;
  v_total    numeric(12,2) := 0;
  v_cantidad numeric(12,3);
begin
  if v_tenant is null then
    raise exception 'cli_cobrar_consulta: sesión sin empresa' using errcode = '42501';
  end if;

  -- la consulta ya cobrada no se cobra dos veces
  select co.sale_id, p.customer_id into v_sale, v_customer
    from public.cli_consultas co
    left join public.cli_pacientes p on p.id = co.paciente_id
   where co.id = p_consulta_id and co.empresa_id = v_tenant and co.is_deleted = false;
  if not found then
    raise exception 'cli_cobrar_consulta: consulta ajena o inexistente' using errcode = '42501';
  end if;
  if v_sale is not null then
    return v_sale;
  end if;

  if p_method not in ('efectivo', 'yape', 'tarjeta', 'transferencia') then
    raise exception 'cli_cobrar_consulta: método inválido' using errcode = '22023';
  end if;

  insert into public.sales (sale_number, customer_id, currency, payment_status, status, total, tenant_id)
  values (public.next_sale_number(), v_customer, 'PEN', 'pagado', 'active', 0, v_tenant)
  returning id into v_sale;

  for v_item in select * from jsonb_array_elements(p_items) loop
    select id, name, price into v_prod
    from public.inv_products
    where id = (v_item ->> 'inv_product_id')::uuid
      and tenant_id = v_tenant
    for update;
    if v_prod.id is null then
      raise exception 'cli_cobrar_consulta: producto ajeno o inexistente' using errcode = '42501';
    end if;
    if coalesce((v_item ->> 'cantidad')::numeric, 1) <= 0 then
      raise exception 'cli_cobrar_consulta: cantidad inválida' using errcode = '22023';
    end if;

    v_cantidad := coalesce((v_item ->> 'cantidad')::numeric, 1);
    v_total := v_total + (coalesce(v_prod.price, 0) * v_cantidad);

    -- El stock y el kardex los mueve el trigger de Inventario sobre sale_items
    -- (20261123000001_inventario_inv_products.sql, 'sale'). La clínica NO
    -- escribe inventory_movements ni descuenta stock: evita el doble descuento.
    insert into public.sale_items (sale_id, product_id, product_title, quantity, unit_price, subtotal, tenant_id)
    values (v_sale, v_prod.id, v_prod.name, v_cantidad, coalesce(v_prod.price, 0),
            coalesce(v_prod.price, 0) * v_cantidad, v_tenant);
  end loop;

  update public.sales
     set subtotal = v_total, total = v_total, payment_method = p_method, paid_at = now()
   where id = v_sale and tenant_id = v_tenant;

  update public.cli_consultas set sale_id = v_sale
   where id = p_consulta_id and empresa_id = v_tenant;

  return v_sale;
end;
$$;
revoke all on function public.cli_cobrar_consulta(uuid, jsonb, text) from public, anon;
grant execute on function public.cli_cobrar_consulta(uuid, jsonb, text) to authenticated;

-- ────────────────────────────────────────────────────────────────────────────
-- PASO 10 · Pruebas negativas (ejecutar con dos usuarios de empresas distintas)
-- ────────────────────────────────────────────────────────────────────────────
-- N-01  usuario de empresa A: select * from cli_pacientes  → 0 filas de empresa B
-- N-02  usuario de empresa A: insert en cli_pacientes con empresa_id de B → rechazo
-- N-03  cli_agendar_cita con paciente de B → 'paciente ajeno o inexistente'
-- N-04  cli_cobrar_consulta dos veces → devuelve el mismo sale_id (idempotente)
-- N-05  cli_cobrar_consulta con producto de B → 'producto ajeno o inexistente'
-- N-06  select * from cli_especies_c como anon → permiso denegado

commit;

-- ────────────────────────────────────────────────────────────────────────────
-- ROLLBACK (comentado, sólo si hace falta deshacer)
-- ────────────────────────────────────────────────────────────────────────────
-- begin;
--   drop function if exists public.cli_cobrar_consulta(uuid, jsonb, text);
--   drop function if exists public.cli_agendar_cita(uuid, uuid, timestamptz, text);
--   drop function if exists public.cli_asegurar_business();
--   alter table public.cli_consultas drop column if exists sale_id;
--   drop table if exists public.cli_consulta_insumos;
--   drop table if exists public.cli_citas;
--   drop table if exists public.cli_contactos;
--   drop table if exists public.cli_vacunas_c;
--   drop table if exists public.cli_servicios_c;
--   drop table if exists public.cli_especies_c;
--   alter table public.cli_configuracion drop column if exists parent_tenant_id;
--   alter table public.cli_configuracion drop column if exists business_id;
--   delete from public.app_catalog where slug = 'clinica';
-- commit;
