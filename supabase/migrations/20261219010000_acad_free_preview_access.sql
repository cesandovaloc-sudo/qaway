-- Migración: Acceso de vista previa gratuita (free_preview_lessons)
-- Fecha: 2026-12-19
-- Alcance: public.acad_is_free_preview_lesson(uuid, uuid)
-- Nota: Mantiene intacta la firma y permisos de public.acad_resolve_course_access(p_course_id uuid)
--       para evitar ambigüedad de sobrecargas en PostgREST (PGRST203) y no romper clientes existentes.

CREATE OR REPLACE FUNCTION public.acad_is_free_preview_lesson(
  p_course_id uuid,
  p_lesson_id uuid
)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
  with course_cfg as (
    select c.id,
           coalesce(c.free_preview_lessons, 0) as preview_count
      from public.acad_courses c
     where c.id = p_course_id
       and c.status = 'published'
       and coalesce(c.free_preview_lessons, 0) > 0
       and (
         c.tenant_id is null
         or (auth.uid() is not null and public.acad_user_in_tenant(c.tenant_id))
       )
  ),
  ordered_modules as (
    select m.id,
           coalesce(p.sort_order, m.sort_order) as root_sort,
           coalesce(p.id, m.id) as root_id,
           case when p.id is null then 0 else 1 end as node_level,
           m.sort_order as node_sort
      from public.acad_modules m
      join course_cfg cfg on cfg.id = m.course_id
      left join public.acad_modules p
        on p.id = m.parent_id
       and p.course_id = m.course_id
  ),
  ranked_lessons as (
    select l.id,
           row_number() over (
             order by om.root_sort asc,
                      om.root_id asc,
                      om.node_level asc,
                      om.node_sort asc,
                      om.id asc,
                      l.sort_order asc,
                      l.id asc
           ) as rn,
           cfg.preview_count
      from public.acad_lessons l
      join ordered_modules om on om.id = l.module_id
      join course_cfg cfg on cfg.id = p_course_id
     where l.status = 'published'
  )
  select exists (
    select 1
      from ranked_lessons rl
     where rl.id = p_lesson_id
       and rl.rn <= rl.preview_count
  );
$function$;

REVOKE ALL ON FUNCTION public.acad_is_free_preview_lesson(uuid, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.acad_is_free_preview_lesson(uuid, uuid) TO anon, authenticated, service_role;

COMMENT ON FUNCTION public.acad_is_free_preview_lesson(uuid, uuid) IS
  'Devuelve true si p_lesson_id pertenece a las primeras free_preview_lessons lecciones publicadas de un curso publicado accesible al usuario (mismo orden que flattenLessonsFromTree).';
