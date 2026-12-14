-- ============================================================
-- HARDENING ANON — AGENDA (5-agendas)
-- [EJECUTADO Y VALIDADO EN BASE] el 2026-12-14 en el SQL Editor.
-- Cierra S-1 y S-2 de docs/5-Cierre_final_y_auditoria/2-Auditoria_seguridad.md
-- Fecha de ejecucion: 2026-12-14
-- Solo permisos y politicas. No toca datos, columnas ni codigo.
-- Ejecutado completo, en una sola transaccion, en el SQL Editor.
-- ============================================================

begin;

set local lock_timeout = '15s';

-- ── 1. S-1: anon deja de leer la tabla completa de negocios ───
-- La politica `agen_negocios_anon_read` (using true) se queda: la web
-- publica necesita resolver el negocio por `slug`. Lo que se corta es el
-- alcance de las columnas: solo las cuatro que usa la reserva publica.
revoke select on public.agen_negocios from anon;
grant select (id, name, slug, timezone) on public.agen_negocios to anon;

-- ── 2. S-2: anon deja de insertar citas directas ─────────────
-- La app inserta solo por `secure_create_booking` (security definer),
-- que valida horario, excepcion, fecha y duracion. Esta politica
-- permitia saltarse esas reglas.
drop policy if exists agen_citas_anon_insert on public.agen_citas;

-- Los permisos de tabla no cambian: `anon` nunca tuvo insert sobre la tabla,
-- solo esta politica. Se deja constancia por si alguien lo anadio despues.
revoke insert on public.agen_citas from anon;

-- PostgREST guarda el esquema en memoria; sin esto tarda en ver el cambio.
notify pgrst, 'reload schema';

-- ── 3. Control: una sola tabla de salida ─────────────────────
select 1 as n, 'anon lee owner_id de agen_negocios (debe ser false)' as control,
       has_column_privilege('anon', 'public.agen_negocios', 'owner_id', 'select')::text as resultado
union all
select 2, 'anon lee whatsapp_number (debe ser false)',
       has_column_privilege('anon', 'public.agen_negocios', 'whatsapp_number', 'select')::text
union all
select 3, 'anon lee slug (debe ser true)',
       has_column_privilege('anon', 'public.agen_negocios', 'slug', 'select')::text
union all
select 4, 'anon lee timezone (debe ser true)',
       has_column_privilege('anon', 'public.agen_negocios', 'timezone', 'select')::text
union all
select 5, 'politica agen_citas_anon_insert sigue existiendo (debe ser 0)',
       (select count(*) from pg_policies
         where schemaname = 'public' and tablename = 'agen_citas'
           and policyname = 'agen_citas_anon_insert')::text
union all
select 6, 'politicas totales en agen_citas (solo debe quedar la del personal, = 1)',
       (select count(*) from pg_policies
         where schemaname = 'public' and tablename = 'agen_citas')::text
union all
select 7, 'la RPC de reserva sigue ejecutable por anon',
       has_function_privilege('anon',
         'public.secure_create_booking(uuid, uuid, text, text, text, timestamptz)',
         'execute')::text
order by n;

commit;

-- ============================================================
-- RESULTADO DE LA EJECUCION (2026-12-14)
-- ============================================================
-- n | control                                           | resultado
-- 1 | anon lee owner_id (false)                         | false
-- 2 | anon lee whatsapp_number (false)                   | false
-- 3 | anon lee slug (true)                              | true
-- 4 | anon lee timezone (true)                           | true
-- 5 | politica agen_citas_anon_insert existe (0)         | 0
-- 6 | politicas totales en agen_citas (= 1 del personal) | 1
-- 7 | RPC ejecutable por anon (true)                     | true
-- Todas las filas coinciden con lo esperado. La fila 6 = 1 es correcta:
-- las politicas anon de insercion ya se habian quitado en
-- 20260928160000_fix_agenda_security_hardening.sql; solo queda la del personal.
-- ============================================================

-- ============================================================
-- ROLLBACK (solo si el control falla)
-- ============================================================
-- begin;
--   grant select on public.agen_negocios to anon;
--   create policy agen_citas_anon_insert on public.agen_citas
--     for insert to anon with check (true);
--   notify pgrst, 'reload schema';
-- commit;
