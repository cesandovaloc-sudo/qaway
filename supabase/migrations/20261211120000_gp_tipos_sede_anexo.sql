-- Migración ejecutada y validada en Supabase (2026-12-11): Success. No rows returned
-- Objetivo: registrar el tipo de sede 'anexo' para que gp_sedes pueda guardar anexos.
-- Contexto: bloque 21.3 (selector Sucursal / Anexo en Paso 1).

insert into public.gp_tipos_sede_c (codigo, nombre)
values ('anexo', 'Anexo')
on conflict (codigo) do nothing;
