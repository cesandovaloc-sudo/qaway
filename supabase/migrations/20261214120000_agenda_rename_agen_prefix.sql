-- ============================================================
-- EJECUTADO Y VALIDADO EN BASE - 2026-12-14 (Supabase SQL Editor)
-- App: Agenda (5-agendas)
-- Objetivo: prefijo de app `agen_` en tablas y vista
-- Norma: qaway-app-bootstrap / references/03 §1
-- Fecha: 2026-12-14
-- Ejecutar completo, en una sola transacción, en el SQL Editor.
--
-- Los cuerpos de las funciones son los VIGENTES de
-- supabase/migrations/20260928160000_fix_agenda_security_hardening.sql
-- (versiones endurecidas), con los nombres de tabla ya renombrados.
-- No se usan las versiones de 20260920102000: están superadas.
--
-- Anti-deadlock: la primera sentencia reserva el candado exclusivo de
-- las siete relaciones en un orden fijo, cuando la transacción todavía
-- no tiene candados propios. Así no se puede formar un ciclo con otra
-- sesión. Si hay contención, `lock_timeout` corta en 15 s y toda la
-- transacción se deshace sin cambios. En ese caso: cerrar sesiones que
-- consulten la base y volver a correr el archivo completo.
-- ============================================================

begin;

-- ── 0. Reserva de candados (va primero, antes de cualquier select) ──
set local lock_timeout = '15s';

lock table
  public.businesses,
  public.event_types,
  public.schedules,
  public.availability_exceptions,
  public.bookings,
  public.reminders,
  public.booked_slots
  in access exclusive mode;

-- ── 1. Conteo previo (anotar los 6 números) ────────────────────
select 'businesses'                  as tabla, count(*) from public.businesses
union all select 'event_types',              count(*) from public.event_types
union all select 'schedules',                count(*) from public.schedules
union all select 'availability_exceptions',  count(*) from public.availability_exceptions
union all select 'bookings',                 count(*) from public.bookings
union all select 'reminders',                count(*) from public.reminders;

-- ── 2. Quitar lo que depende del nombre o del tipo compuesto ───
drop trigger if exists agenda_auto_reminders_trg on public.bookings;

drop function if exists public.secure_create_booking(uuid, uuid, text, text, text, timestamptz);
drop function if exists public.secure_manage_booking(uuid, text, timestamptz, int);
drop function if exists public.agenda_auto_reminders();

-- ── 3. Renombrar tablas (conserva filas, RLS y permisos) ───────
alter table public.businesses               rename to agen_negocios;
alter table public.event_types              rename to agen_servicios_c;
alter table public.schedules                rename to agen_horarios;
alter table public.availability_exceptions  rename to agen_excepciones;
alter table public.bookings                 rename to agen_citas;
alter table public.reminders                rename to agen_recordatorios;

-- ── 4. Renombrar la vista (conserva el grant a anon) ───────────
alter view public.booked_slots rename to agen_slots_ocupados;

-- ── 5. Renombrar índices conocidos ─────────────────────────────
alter index if exists public.idx_bookings_business_date rename to idx_agen_citas_negocio_fecha;
alter index if exists public.idx_reminders_pending       rename to idx_agen_recordatorios_pendientes;
alter index if exists public.idx_bookings_token          rename to idx_agen_citas_token;
alter index if exists public.bookings_customer_id_idx    rename to agen_citas_customer_id_idx;

-- Índices que aún conserven el nombre viejo (incluye el del EXCLUDE):
-- el bloque solo los lista para renombrarlos en un paso aparte.
do $$
declare r record;
begin
  for r in
    select c.relname as nombre
      from pg_class c
      join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public'
       and c.relkind = 'i'
       and c.relname ~ '^(idx_)?(bookings|booked_slots|businesses|event_types|schedules|availability_exceptions|reminders)_'
  loop
    raise notice 'Índice con nombre viejo detectado: %', r.nombre;
  end loop;
end $$;

-- ── 6. Recrear funciones con nombres nuevos ────────────────────

-- 6.1 Recordatorios automáticos al crear la cita (mismo cuerpo vigente)
create or replace function public.agenda_auto_reminders()
returns trigger
language plpgsql security definer
set search_path = public
as $$
begin
  insert into public.agen_recordatorios (booking_id, channel, kind, send_at, status)
  values
    (new.id, 'email',    'confirmation', now(),                              'pending'),
    (new.id, 'whatsapp', 'confirmation', now(),                              'pending'),
    (new.id, 'email',    'reminder',     new.start_at - interval '24 hours', 'pending'),
    (new.id, 'whatsapp', 'reminder',     new.start_at - interval '1 hour',   'pending');
  return new;
end;
$$;

create trigger agenda_auto_reminders_trg
after insert on public.agen_citas
for each row execute function public.agenda_auto_reminders();

-- 6.2 Gestión por token: versión endurecida (items #1 #6 #8)
create function public.secure_manage_booking(
  p_token uuid,
  p_action text,
  p_new_start timestamptz default null,
  p_duration_minutes int default null
)
returns jsonb
language plpgsql security definer
set search_path = public
as $$
declare
  v_booking public.agen_citas;
  v_ev      public.agen_servicios_c;
  v_biz     public.agen_negocios;
  v_timezone text;
  v_local   timestamp;
  v_dow     int;
  v_duration int;
  v_end     timestamptz;
  v_new_token uuid;
  v_exc_available boolean;
  v_exc_start time;
  v_exc_end   time;
  v_win_start time;
  v_win_end   time;
begin
  select * into v_booking from public.agen_citas where cancel_token = p_token;
  if not found then
    raise exception 'Cita no encontrada o enlace invalido';
  end if;

  if v_booking.token_consumed_at is not null then
    raise exception 'Este enlace ya fue utilizado';
  end if;
  if v_booking.token_expires_at is not null and v_booking.token_expires_at < now() then
    raise exception 'Este enlace ha expirado';
  end if;

  select * into v_ev from public.agen_servicios_c where id = v_booking.event_type_id;
  select * into v_biz from public.agen_negocios where id = v_booking.business_id;
  v_duration := coalesce(v_ev.duration_minutes, 30);

  if p_action = 'info' then
    return jsonb_build_object(
      'id',             v_booking.id,
      'business_id',    v_booking.business_id,
      'event_type_id',  v_booking.event_type_id,
      'customer_name',  v_booking.customer_name,
      'start_at',       v_booking.start_at,
      'end_at',         v_booking.end_at,
      'status',         v_booking.status,
      'event_types',    jsonb_build_object('title', v_ev.title),
      'businesses',     jsonb_build_object('name', v_biz.name)
    );
  end if;

  if p_action = 'cancel' then
    update public.agen_citas
       set status = 'cancelled',
           token_consumed_at = now()
     where id = v_booking.id;
    return jsonb_build_object('id', v_booking.id, 'status', 'cancelled');
  end if;

  if p_action <> 'reschedule' then
    raise exception 'Accion no valida';
  end if;

  if p_new_start is null then
    raise exception 'Faltan datos para reprogramar';
  end if;
  if p_new_start <= now() then
    raise exception 'No puedes reprogramar en el pasado';
  end if;
  if p_duration_minutes is not null and p_duration_minutes <> v_duration then
    raise exception 'Duracion no permitida para este servicio';
  end if;

  v_timezone := coalesce(nullif(trim(v_biz.timezone), ''), 'UTC');
  v_local := p_new_start at time zone v_timezone;
  v_dow := (extract(isodow from v_local)::int + 6) % 7;

  v_exc_available := null;
  select x.is_available, x.start_time, x.end_time
    into v_exc_available, v_exc_start, v_exc_end
    from public.agen_excepciones x
   where x.business_id = v_booking.business_id
     and x.exception_date = v_local::date
   limit 1;
  if found and coalesce(v_exc_available, false) = false then
    raise exception 'Dia no disponible para el negocio';
  end if;

  select s.start_time, s.end_time
    into v_win_start, v_win_end
    from public.agen_horarios s
   where s.business_id = v_booking.business_id
     and s.day_of_week = v_dow
   limit 1;
  if not found then
    raise exception 'El negocio no atiende este dia';
  end if;

  if v_exc_available is true and v_exc_start is not null and v_exc_end is not null then
    v_win_start := v_exc_start;
    v_win_end := v_exc_end;
  end if;

  if v_local::time < v_win_start or v_local::time >= v_win_end then
    raise exception 'Horario fuera de disponibilidad';
  end if;

  v_end := p_new_start + make_interval(mins => v_duration);
  if (v_end at time zone v_timezone)::time > v_win_end then
    raise exception 'La cita excede el horario de atencion';
  end if;

  v_new_token := gen_random_uuid();
  update public.agen_citas
     set start_at = p_new_start,
         end_at = v_end,
         status = 'confirmed',
         cancel_token = v_new_token,
         token_expires_at = now() + interval '30 days',
         token_consumed_at = null
   where id = v_booking.id;

  return jsonb_build_object(
    'id',             v_booking.id,
    'business_id',    v_booking.business_id,
    'event_type_id',  v_booking.event_type_id,
    'customer_name',  v_booking.customer_name,
    'start_at',       p_new_start,
    'end_at',         v_end,
    'status',         'confirmed',
    'cancel_token',   v_new_token,
    'event_types',    jsonb_build_object('title', v_ev.title),
    'businesses',     jsonb_build_object('name', v_biz.name)
  );
end;
$$;

-- 6.3 Reserva pública: único camino de alta (versión endurecida)
create function public.secure_create_booking(
  p_business_id uuid,
  p_event_type_id uuid,
  p_customer_name text,
  p_customer_email text,
  p_customer_phone text,
  p_start_at timestamptz
)
returns jsonb
language plpgsql security definer
set search_path = public
as $$
declare
  v_ev      public.agen_servicios_c;
  v_biz     public.agen_negocios;
  v_booking public.agen_citas;
  v_timezone text;
  v_local   timestamp;
  v_dow     int;
  v_duration int;
  v_end     timestamptz;
  v_exc_available boolean;
  v_exc_start time;
  v_exc_end   time;
  v_win_start time;
  v_win_end   time;
begin
  if p_customer_name is null or trim(p_customer_name) = '' then
    raise exception 'Nombre requerido';
  end if;
  if p_customer_email is null or trim(p_customer_email) = '' then
    raise exception 'Correo requerido';
  end if;

  select * into v_biz from public.agen_negocios where id = p_business_id;
  if not found then
    raise exception 'Negocio no encontrado';
  end if;

  select * into v_ev from public.agen_servicios_c where id = p_event_type_id;
  if not found then
    raise exception 'Servicio no encontrado';
  end if;
  if v_ev.business_id is distinct from p_business_id then
    raise exception 'Servicio invalido para este negocio';
  end if;
  if coalesce(v_ev.is_active, true) = false then
    raise exception 'Servicio no disponible';
  end if;
  if coalesce(v_ev.price, 0) > 0 then
    raise exception 'Este servicio requiere pago coordinado';
  end if;

  v_duration := coalesce(v_ev.duration_minutes, 30);

  if p_start_at <= now() then
    raise exception 'No puedes reservar en el pasado';
  end if;

  v_timezone := coalesce(nullif(trim(v_biz.timezone), ''), 'UTC');
  v_local := p_start_at at time zone v_timezone;
  v_dow := (extract(isodow from v_local)::int + 6) % 7;

  v_exc_available := null;
  select x.is_available, x.start_time, x.end_time
    into v_exc_available, v_exc_start, v_exc_end
    from public.agen_excepciones x
   where x.business_id = p_business_id
     and x.exception_date = v_local::date
   limit 1;
  if found and coalesce(v_exc_available, false) = false then
    raise exception 'Dia no disponible para el negocio';
  end if;

  select s.start_time, s.end_time
    into v_win_start, v_win_end
    from public.agen_horarios s
   where s.business_id = p_business_id
     and s.day_of_week = v_dow
   limit 1;
  if not found then
    raise exception 'El negocio no atiende este dia';
  end if;

  if v_exc_available is true and v_exc_start is not null and v_exc_end is not null then
    v_win_start := v_exc_start;
    v_win_end := v_exc_end;
  end if;

  if v_local::time < v_win_start or v_local::time >= v_win_end then
    raise exception 'Horario fuera de disponibilidad';
  end if;

  v_end := p_start_at + make_interval(mins => v_duration);
  if (v_end at time zone v_timezone)::time > v_win_end then
    raise exception 'La cita excede el horario de atencion';
  end if;

  with ins as (
    insert into public.agen_citas (
      business_id, event_type_id, customer_name, customer_email, customer_phone,
      start_at, end_at, status, payment_status, payment_intent_id,
      cancel_token, token_expires_at, token_consumed_at
    ) values (
      p_business_id, p_event_type_id,
      trim(p_customer_name), lower(trim(p_customer_email)), p_customer_phone,
      p_start_at, v_end, 'confirmed', 'pending', null,
      gen_random_uuid(), now() + interval '30 days', null
    )
    returning *
  )
  select * into v_booking from ins;

  return jsonb_build_object(
    'id',             v_booking.id,
    'business_id',    v_booking.business_id,
    'event_type_id',  v_booking.event_type_id,
    'customer_name',  v_booking.customer_name,
    'start_at',       v_booking.start_at,
    'end_at',         v_booking.end_at,
    'status',         v_booking.status,
    'cancel_token',   v_booking.cancel_token,
    'event_types',    jsonb_build_object('title', v_ev.title),
    'businesses',     jsonb_build_object('name', v_biz.name)
  );
end;
$$;

-- ── 7. Permisos de las funciones recreadas ────────────────────
grant execute on function public.secure_create_booking(uuid, uuid, text, text, text, timestamptz) to anon, authenticated;
grant execute on function public.secure_manage_booking(uuid, text, timestamptz, int) to anon, authenticated;

-- ── 8. Control: ningún objeto debe citar los nombres viejos ───
select c.relname, c.relkind
  from pg_class c join pg_namespace n on n.oid = c.relnamespace
 where n.nspname = 'public'
   and c.relname in ('businesses','event_types','schedules',
                     'availability_exceptions','bookings','reminders','booked_slots');

-- Solo funciones normales: `prokind = 'f'`. Sin ese filtro,
-- pg_get_functiondef se aplica a agregados del sistema como array_agg
-- y Postgres devuelve 42809 "is an aggregate function".
select p.proname
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
 where n.nspname = 'public'
   and p.prokind = 'f'
   and pg_get_functiondef(p.oid) ~ '(businesses|event_types|schedules|availability_exceptions|bookings|reminders|booked_slots)';

select 'agen_negocios'          as tabla, count(*) from public.agen_negocios
union all select 'agen_servicios_c',       count(*) from public.agen_servicios_c
union all select 'agen_horarios',          count(*) from public.agen_horarios
union all select 'agen_excepciones',       count(*) from public.agen_excepciones
union all select 'agen_citas',             count(*) from public.agen_citas
union all select 'agen_recordatorios',     count(*) from public.agen_recordatorios;

commit;

-- ============================================================
-- ROLLBACK (solo si el control falla)
-- ============================================================
-- begin;
-- lock table public.agen_citas, public.agen_recordatorios, public.agen_horarios,
--            public.agen_excepciones, public.agen_servicios_c, public.agen_negocios,
--            public.agen_slots_ocupados in access exclusive mode;
-- drop trigger if exists agenda_auto_reminders_trg on public.agen_citas;
-- drop function if exists public.secure_create_booking(uuid, uuid, text, text, text, timestamptz);
-- drop function if exists public.secure_manage_booking(uuid, text, timestamptz, int);
-- drop function if exists public.agenda_auto_reminders();
-- alter view public.agen_slots_ocupados rename to booked_slots;
-- alter table public.agen_recordatorios rename to reminders;
-- alter table public.agen_citas         rename to bookings;
-- alter table public.agen_excepciones   rename to availability_exceptions;
-- alter table public.agen_horarios      rename to schedules;
-- alter table public.agen_servicios_c   rename to event_types;
-- alter table public.agen_negocios      rename to businesses;
-- (luego recrear las tres funciones con los nombres viejos, cuerpo de 20260928160000)
-- commit;
