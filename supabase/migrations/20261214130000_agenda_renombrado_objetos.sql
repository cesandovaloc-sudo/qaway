-- ============================================================
-- EJECUTADO Y VALIDADO EN BASE — 2026-12-14
-- App: Agenda (5-agendas)
-- Cierra la nomenclatura: índices, constraints y políticas al prefijo `agen_`
-- Fecha: 2026-12-14
-- No toca columnas ni código de la app. Solo nombres de objetos.
--
-- Control devuelto por el SQL Editor tras el `commit`:
--   1. índices con nombre viejo            = 0
--   2. constraints con nombre viejo        = 0
--   3. políticas sin prefijo agen_         = 0
--   4. políticas totales                   = 9
--   5. índices totales con prefijo agen_   = 10
-- ============================================================

begin;

-- Reserva de candados en orden fijo, antes de cualquier select.
set local lock_timeout = '15s';

lock table
  public.agen_negocios,
  public.agen_servicios_c,
  public.agen_horarios,
  public.agen_excepciones,
  public.agen_citas,
  public.agen_recordatorios
  in access exclusive mode;

-- ── 1. Control previo ─────────────────────────────────────────
select 'indices viejos' as control, count(*)::text as total
  from pg_class c join pg_namespace n on n.oid = c.relnamespace
 where n.nspname = 'public' and c.relkind = 'i'
   and c.relname ~ '^(businesses|event_types|schedules|availability_exceptions|bookings|reminders)_'
union all
select 'constraints viejos', count(*)::text
  from pg_constraint p join pg_class c on c.oid = p.conrelid
  join pg_namespace n on n.oid = c.relnamespace
 where n.nspname = 'public'
   and c.relname in ('agen_negocios','agen_servicios_c','agen_horarios',
                     'agen_excepciones','agen_citas','agen_recordatorios')
   and p.conname ~ '^(businesses|event_types|schedules|availability_exceptions|bookings|reminders|valid_time_range)'
union all
select 'politicas sin prefijo agen_', count(*)::text
  from pg_policies
 where schemaname = 'public'
   and tablename in ('agen_negocios','agen_servicios_c','agen_horarios',
                     'agen_excepciones','agen_citas','agen_recordatorios')
   and policyname !~ '^agen_';

-- ── 2. Renombrar constraints ──────────────────────────────────
-- Va primero: al renombrar la constraint de una primary key o unique,
-- Postgres arrastra el índice. Así no hay dos pasos peleando.
do $$
declare
  r record;
  v_new text;
begin
  for r in
    select c.relname as tabla, p.conname
      from pg_constraint p
      join pg_class c on c.oid = p.conrelid
      join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public'
       and c.relname in ('agen_negocios','agen_servicios_c','agen_horarios',
                         'agen_excepciones','agen_citas','agen_recordatorios')
       and p.conname ~ '^(businesses|event_types|schedules|availability_exceptions|bookings|reminders|valid_time_range)'
     order by c.relname, p.conname
  loop
    v_new := case
      when r.conname = 'valid_time_range'
        then 'agen_horarios_rango_valido'
      when r.conname = 'bookings_business_id_slot_range_excl'
        then 'agen_citas_excl_solape'
      when r.conname like 'availability_exceptions_%'
        then 'agen_excepciones_' || substr(r.conname, 25)
      when r.conname like 'event_types_%'
        then 'agen_servicios_c_' || substr(r.conname, 13)
      when r.conname like 'businesses_%'
        then 'agen_negocios_' || substr(r.conname, 12)
      when r.conname like 'schedules_%'
        then 'agen_horarios_' || substr(r.conname, 11)
      when r.conname like 'bookings_%'
        then 'agen_citas_' || substr(r.conname, 10)
      when r.conname like 'reminders_%'
        then 'agen_recordatorios_' || substr(r.conname, 11)
    end;

    if v_new is not null and not exists (
      select 1 from pg_constraint p2
        join pg_class c2 on c2.oid = p2.conrelid
       where c2.relname = r.tabla and p2.conname = v_new
    ) then
      execute format('alter table public.%I rename constraint %I to %I', r.tabla, r.conname, v_new);
      raise notice 'constraint % -> %', r.conname, v_new;
    end if;
  end loop;
end $$;

-- ── 3. Renombrar índices que sigan con nombre viejo ───────────
do $$
declare
  r record;
  v_new text;
begin
  for r in
    select c.relname
      from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relkind = 'i'
       and c.relname ~ '^(businesses|event_types|schedules|availability_exceptions|bookings|reminders)_'
     order by c.relname
  loop
    v_new := case
      when r.relname = 'bookings_business_id_slot_range_excl'
        then 'agen_citas_excl_solape'
      when r.relname like 'availability_exceptions_%'
        then 'agen_excepciones_' || substr(r.relname, 25)
      when r.relname like 'event_types_%'
        then 'agen_servicios_c_' || substr(r.relname, 13)
      when r.relname like 'businesses_%'
        then 'agen_negocios_' || substr(r.relname, 12)
      when r.relname like 'schedules_%'
        then 'agen_horarios_' || substr(r.relname, 11)
      when r.relname like 'bookings_%'
        then 'agen_citas_' || substr(r.relname, 10)
      when r.relname like 'reminders_%'
        then 'agen_recordatorios_' || substr(r.relname, 11)
    end;

    if v_new is not null and not exists (
      select 1 from pg_class c2 join pg_namespace n2 on n2.oid = c2.relnamespace
       where n2.nspname = 'public' and c2.relname = v_new
    ) then
      execute format('alter index public.%I rename to %I', r.relname, v_new);
      raise notice 'indice % -> %', r.relname, v_new;
    end if;
  end loop;
end $$;

-- ── 4. Renombrar políticas ────────────────────────────────────
do $$
declare
  r record;
begin
  for r in
    select * from (values
      ('agen_negocios',     'businesses_tenant_owner', 'agen_negocios_tenant_owner'),
      ('agen_negocios',     'anon_read_business',      'agen_negocios_anon_read'),
      ('agen_servicios_c',  'agenda_child_owner',      'agen_servicios_c_owner'),
      ('agen_servicios_c',  'anon_read_active_events', 'agen_servicios_c_anon_active'),
      ('agen_horarios',     'agenda_child_owner',      'agen_horarios_owner'),
      ('agen_horarios',     'anon_read_schedules',     'agen_horarios_anon_read'),
      ('agen_excepciones',  'agenda_child_owner',      'agen_excepciones_owner'),
      ('agen_excepciones',  'anon_read_exceptions',    'agen_excepciones_anon_read'),
      ('agen_citas',        'agenda_bookings_owner',   'agen_citas_owner'),
      ('agen_citas',        'anon_insert_booking',     'agen_citas_anon_insert'),
      ('agen_citas',        'anon_read_own_booking',   'agen_citas_anon_read_own'),
      ('agen_citas',        'anon_update_own_booking', 'agen_citas_anon_update_own')
    ) as v(tabla, viejo, nuevo)
  loop
    if exists (
      select 1 from pg_policies
       where schemaname = 'public' and tablename = r.tabla and policyname = r.viejo
    ) then
      execute format('alter policy %I on public.%I rename to %I', r.viejo, r.tabla, r.nuevo);
      raise notice 'politica % en % -> %', r.viejo, r.tabla, r.nuevo;
    end if;
  end loop;
end $$;

-- ── 5. Control final: todo debe quedar en 0 ───────────────────
select 1 as n, 'indices con nombre viejo' as control,
       (select count(*) from pg_class c join pg_namespace n on n.oid = c.relnamespace
         where n.nspname = 'public' and c.relkind = 'i'
           and c.relname ~ '^(businesses|event_types|schedules|availability_exceptions|bookings|reminders)_')::text as resultado
union all
select 2, 'constraints con nombre viejo',
       (select count(*) from pg_constraint p join pg_class c on c.oid = p.conrelid
          join pg_namespace n on n.oid = c.relnamespace
         where n.nspname = 'public'
           and c.relname in ('agen_negocios','agen_servicios_c','agen_horarios',
                             'agen_excepciones','agen_citas','agen_recordatorios')
           and p.conname ~ '^(businesses|event_types|schedules|availability_exceptions|bookings|reminders|valid_time_range)')::text
union all
select 3, 'politicas sin prefijo agen_',
       (select count(*) from pg_policies
         where schemaname = 'public'
           and tablename in ('agen_negocios','agen_servicios_c','agen_horarios',
                             'agen_excepciones','agen_citas','agen_recordatorios')
           and policyname !~ '^agen_')::text
union all
select 4, 'politicas totales (debe seguir en 9)',
       (select count(*) from pg_policies
         where schemaname = 'public'
           and tablename in ('agen_negocios','agen_servicios_c','agen_horarios',
                             'agen_excepciones','agen_citas','agen_recordatorios'))::text
union all
select 5, 'indices totales (no debe bajar)',
       (select count(*) from pg_class c join pg_namespace n on n.oid = c.relnamespace
         where n.nspname = 'public' and c.relkind = 'i'
           and c.relname ~ '^agen_')::text
order by n;

commit;

-- ============================================================
-- ROLLBACK (solo si el control falla)
-- ============================================================
-- Ejecutar los `raise notice` en orden inverso con `alter ... rename` al
-- nombre viejo. El mapeo está en los bloques 2, 3 y 4 de este archivo.
