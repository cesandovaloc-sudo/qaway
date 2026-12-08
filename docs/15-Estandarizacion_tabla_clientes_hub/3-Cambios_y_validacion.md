# 3. Cambios y Validación — SQL Propuesto (Sin Ejecutar)

**Estado:** **[EJECUTADO Y VALIDADO]** (2026-12-04) — Migración registrada en `supabase/migrations/20261204164800_customers_hub_y_hardening_inventario.sql`.

**Resultado de validación en vivo:**
* `anon_privileges`: `[]` (0 privilegios `anon` en `customers`, `inventory_locations`, `inventory_movements`, `invoices`, `invoice_lines`).
* `customers_indexes`: `customers_pkey`, `customers_tenant_idx`, `customers_doc_number_idx`, `customers_doc_unique` (por `tenant_id, doc_type, doc_number` con `is_deleted = false`), `customers_tenant_email_idx` (por `tenant_id, lower(email)` con `is_deleted = false`).
* `customers_policies`: `customers_hub_select`, `customers_hub_insert`, `customers_hub_update`, `customers_hub_delete` (todas `TO authenticated`, sin candado de plan `'inventario'`).

---

## Borrador SQL propuesto

```sql
-- ============================================================================
-- Estandarización de public.customers como tabla maestra de Clientes del Hub
-- + Endurecimiento RLS (cero anon) en tablas operativas de Inventario
-- ============================================================================

begin;

-- 1) Asegurar helper estándar updated_at
create or replace function public.hub_set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 2) public.customers: columnas estándar del Hub
alter table public.customers
  add column if not exists updated_at timestamptz not null default now(),
  add column if not exists created_by uuid references auth.users (id) on delete set null,
  add column if not exists updated_by uuid references auth.users (id) on delete set null,
  add column if not exists is_deleted boolean not null default false;

drop trigger if exists trg_customers_updated_at on public.customers;
create trigger trg_customers_updated_at
  before update on public.customers
  for each row execute function public.hub_set_updated_at();

-- 3) public.customers: índices multi-tenant y unicidad por empresa
create index if not exists customers_tenant_idx
  on public.customers (tenant_id);

drop index if exists public.customers_doc_unique;
create unique index if not exists customers_doc_unique
  on public.customers (tenant_id, doc_type, doc_number)
  where doc_type is not null
    and doc_type <> 'SIN_DOC'
    and doc_number is not null
    and doc_number <> ''
    and is_deleted = false;

create index if not exists customers_tenant_email_idx
  on public.customers (tenant_id, lower(email))
  where email is not null
    and email <> ''
    and is_deleted = false;

-- 4) public.customers: cerrar anon y desacoplar RLS del plan 'inventario'
revoke all on table public.customers from anon;
grant select, insert, update, delete on table public.customers to authenticated;
grant all on table public.customers to service_role;

alter table public.customers enable row level security;

drop policy if exists "customers_tenant_plan_all" on public.customers;
drop policy if exists "customers_tenant_all" on public.customers;
drop policy if exists "customers_hub_select" on public.customers;
drop policy if exists "customers_hub_insert" on public.customers;
drop policy if exists "customers_hub_update" on public.customers;
drop policy if exists "customers_hub_delete" on public.customers;

create policy "customers_hub_select"
  on public.customers for select
  to authenticated
  using (
    public.is_platform_admin()
    or tenant_id = public.get_auth_tenant_id()
  );

create policy "customers_hub_insert"
  on public.customers for insert
  to authenticated
  with check (
    public.is_platform_admin()
    or tenant_id = public.get_auth_tenant_id()
  );

create policy "customers_hub_update"
  on public.customers for update
  to authenticated
  using (
    public.is_platform_admin()
    or tenant_id = public.get_auth_tenant_id()
  )
  with check (
    public.is_platform_admin()
    or tenant_id = public.get_auth_tenant_id()
  );

create policy "customers_hub_delete"
  on public.customers for delete
  to authenticated
  using (
    public.is_platform_admin()
    or tenant_id = public.get_auth_tenant_id()
  );

-- 5) Tablas operativas de Inventario: revocar anon y separar políticas TO authenticated
revoke all on table public.inventory_locations from anon;
revoke all on table public.inventory_movements from anon;
revoke all on table public.invoices from anon;
revoke all on table public.invoice_lines from anon;

grant select, insert, update, delete on table public.inventory_locations to authenticated;
grant select, insert, update, delete on table public.inventory_movements to authenticated;
grant select, insert, update, delete on table public.invoices to authenticated;
grant select, insert, update, delete on table public.invoice_lines to authenticated;

grant all on table public.inventory_locations to service_role;
grant all on table public.inventory_movements to service_role;
grant all on table public.invoices to service_role;
grant all on table public.invoice_lines to service_role;

-- inventory_locations
drop policy if exists "inventory_locations_tenant_plan_all" on public.inventory_locations;
create policy "inventory_locations_select" on public.inventory_locations for select to authenticated
  using (public.is_platform_admin() or (tenant_id = public.get_auth_tenant_id() and public.user_can_use_feature('inventario'::text, 'inventory'::text)));
create policy "inventory_locations_insert" on public.inventory_locations for insert to authenticated
  with check (public.is_platform_admin() or (tenant_id = public.get_auth_tenant_id() and public.user_can_use_feature('inventario'::text, 'inventory'::text)));
create policy "inventory_locations_update" on public.inventory_locations for update to authenticated
  using (public.is_platform_admin() or (tenant_id = public.get_auth_tenant_id() and public.user_can_use_feature('inventario'::text, 'inventory'::text)))
  with check (public.is_platform_admin() or (tenant_id = public.get_auth_tenant_id() and public.user_can_use_feature('inventario'::text, 'inventory'::text)));
create policy "inventory_locations_delete" on public.inventory_locations for delete to authenticated
  using (public.is_platform_admin() or (tenant_id = public.get_auth_tenant_id() and public.user_can_use_feature('inventario'::text, 'inventory'::text)));

-- inventory_movements
drop policy if exists "inventory_movements_tenant_plan_all" on public.inventory_movements;
create policy "inventory_movements_select" on public.inventory_movements for select to authenticated
  using (public.is_platform_admin() or (tenant_id = public.get_auth_tenant_id() and public.user_can_use_feature('inventario'::text, 'inventory'::text)));
create policy "inventory_movements_insert" on public.inventory_movements for insert to authenticated
  with check (public.is_platform_admin() or (tenant_id = public.get_auth_tenant_id() and public.user_can_use_feature('inventario'::text, 'inventory'::text)));
create policy "inventory_movements_update" on public.inventory_movements for update to authenticated
  using (public.is_platform_admin() or (tenant_id = public.get_auth_tenant_id() and public.user_can_use_feature('inventario'::text, 'inventory'::text)))
  with check (public.is_platform_admin() or (tenant_id = public.get_auth_tenant_id() and public.user_can_use_feature('inventario'::text, 'inventory'::text)));
create policy "inventory_movements_delete" on public.inventory_movements for delete to authenticated
  using (public.is_platform_admin() or (tenant_id = public.get_auth_tenant_id() and public.user_can_use_feature('inventario'::text, 'inventory'::text)));

-- invoices (incluye índice único por tenant)
alter table public.invoices drop constraint if exists invoices_numero_unique;
drop index if exists public.invoices_numero_unique;
create unique index if not exists invoices_tenant_numero_unique
  on public.invoices (tenant_id, numero);

drop policy if exists "invoices_tenant_all" on public.invoices;
create policy "invoices_select" on public.invoices for select to authenticated
  using (public.is_platform_admin() or public.is_admin() or tenant_id = public.get_auth_tenant_id());
create policy "invoices_insert" on public.invoices for insert to authenticated
  with check (public.is_platform_admin() or public.is_admin() or tenant_id = public.get_auth_tenant_id());
create policy "invoices_update" on public.invoices for update to authenticated
  using (public.is_platform_admin() or public.is_admin() or tenant_id = public.get_auth_tenant_id())
  with check (public.is_platform_admin() or public.is_admin() or tenant_id = public.get_auth_tenant_id());
create policy "invoices_delete" on public.invoices for delete to authenticated
  using (public.is_platform_admin() or public.is_admin() or tenant_id = public.get_auth_tenant_id());

-- invoice_lines
drop policy if exists "invoice_lines_tenant_all" on public.invoice_lines;
create policy "invoice_lines_select" on public.invoice_lines for select to authenticated
  using (public.is_platform_admin() or public.is_admin() or tenant_id = public.get_auth_tenant_id());
create policy "invoice_lines_insert" on public.invoice_lines for insert to authenticated
  with check (public.is_platform_admin() or public.is_admin() or tenant_id = public.get_auth_tenant_id());
create policy "invoice_lines_update" on public.invoice_lines for update to authenticated
  using (public.is_platform_admin() or public.is_admin() or tenant_id = public.get_auth_tenant_id())
  with check (public.is_platform_admin() or public.is_admin() or tenant_id = public.get_auth_tenant_id());
create policy "invoice_lines_delete" on public.invoice_lines for delete to authenticated
  using (public.is_platform_admin() or public.is_admin() or tenant_id = public.get_auth_tenant_id());

commit;
```

---

## Consulta de validación post-ejecución

```sql
SELECT jsonb_build_object(
  'anon_privileges', (
    SELECT coalesce(jsonb_agg(jsonb_build_object('table', table_name, 'privilege', privilege_type)), '[]'::jsonb)
    FROM information_schema.table_privileges
    WHERE table_schema = 'public'
      AND grantee = 'anon'
      AND table_name IN ('customers', 'inventory_locations', 'inventory_movements', 'invoices', 'invoice_lines')
  ),
  'customers_indexes', (
    SELECT jsonb_agg(indexdef ORDER BY indexname)
    FROM pg_indexes
    WHERE schemaname = 'public' AND tablename = 'customers'
  ),
  'customers_policies', (
    SELECT jsonb_agg(jsonb_build_object('policy', policyname, 'roles', roles, 'cmd', cmd) ORDER BY policyname)
    FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'customers'
  )
) AS validacion;
```
