-- Migración ejecutada en Supabase (2026-12-12): Success. No rows returned
-- Objetivo: cerrar las brechas de reglas de tablas detectadas en la auditoría
-- de docs/23-Variaciones_areas_por_sucursal_UGEL/4-Auditoria-reglas-tablas-nuevas.md
--   · gp_areas: FK de empresa_id a tenants, trigger updated_at, glosario
--   · gp_sede_miembros: trigger updated_at, glosario
--   · gp_tipos_avance_c: glosario
-- Base: 20261210190000 (gp_areas), 20261202000000 (gp_sede_miembros),
--       20261122000000 (función public.gp_set_updated_at).
-- No re-ejecutar el paso 2 si la restricción ya existe: sin guarda, da error de
-- restricción duplicada. El resto sí es idempotente.

begin;

-- 1) Control previo: áreas cuya empresa no existe. Debe salir 0 filas.
select a.empresa_id, count(*) as areas
from public.gp_areas a
left join public.tenants t on t.id = a.empresa_id
where t.id is null
group by a.empresa_id;

-- 2) FK de tenant en gp_areas (faltaba; gp_sede_miembros ya la tenía).
alter table public.gp_areas
  add constraint gp_areas_empresa_id_fkey
  foreign key (empresa_id) references public.tenants(id) on delete cascade;

-- 3) Triggers de updated_at. Faltaban porque el bucle de 20261122000000 corrió
--    antes de que existieran estas dos tablas.
drop trigger if exists trg_gp_areas_updated_at on public.gp_areas;
create trigger trg_gp_areas_updated_at
  before update on public.gp_areas
  for each row execute function public.gp_set_updated_at();

drop trigger if exists trg_gp_sede_miembros_updated_at on public.gp_sede_miembros;
create trigger trg_gp_sede_miembros_updated_at
  before update on public.gp_sede_miembros
  for each row execute function public.gp_set_updated_at();

-- 4) Glosario en el mismo SQL, según 4.0 §6.
comment on table public.gp_areas is
'Áreas de la estructura organizacional del Gestor de Proyectos: la jerarquía del Paso 1 y las áreas propias de cada sede. sede_id NULL = área de la Matriz, compartida por todas las sedes; sede_id con UUID = área propia de esa sede. Columnas: id (uuid, PK del área); empresa_id (uuid, empresa dueña; FK a tenants, borrado en cascada); parent_id (uuid, área padre del mismo ámbito empresa+sede; FK a gp_areas, borrado en cascada); nombre (text, nombre visible); codigo (text, código único por empresa y sede; nulo permitido); orden (integer, orden entre áreas hermanas); metadata (jsonb, datos extra); sede_id (uuid, sede dueña; NULL = Matriz; FK a gp_sedes, borrado en cascada); created_at (timestamptz, alta); updated_at (timestamptz, último cambio automático).';

comment on table public.gp_sede_miembros is
'Personas asignadas a una sede del Gestor de Proyectos, con su área y responsabilidad. Columnas: id (uuid, PK); empresa_id (uuid, empresa dueña; FK a tenants, borrado en cascada); sede_id (uuid, sede asignada; FK a gp_sedes, borrado en cascada); area_id (uuid, área dentro de la sede; FK a gp_areas, se pone NULL al borrar el área); user_id (uuid, usuario del Hub asignado; FK a users, se pone NULL al borrar el usuario); responsibility (text, responsabilidad en la sede); is_primary (boolean, responsable principal de la sede); status (text, active o inactive); metadata (jsonb, datos extra); created_at y updated_at (timestamptz, alta y último cambio).';

comment on table public.gp_tipos_avance_c is
'Catálogo de tipos de registro de avance de tareas y nodos EDT (tabla 11 del modelo, tipología PMI). Cada código clasifica un registro de gp_avances y explica su sustento. Columnas: id (uuid, PK); codigo (text, código único que usan gp_avances.tipo_codigo); nombre (text, nombre visible); alias (text, nombre corto opcional); descripcion (text, cuándo usar ese tipo); orden (integer, orden de presentación); activo (boolean, si se puede elegir); metadata (jsonb, datos extra); created_at y updated_at (timestamptz).';

commit;

-- Rollback:
-- comment on table public.gp_areas is null;
-- comment on table public.gp_sede_miembros is null;
-- comment on table public.gp_tipos_avance_c is null;
-- drop trigger if exists trg_gp_sede_miembros_updated_at on public.gp_sede_miembros;
-- drop trigger if exists trg_gp_areas_updated_at on public.gp_areas;
-- alter table public.gp_areas drop constraint if exists gp_areas_empresa_id_fkey;
