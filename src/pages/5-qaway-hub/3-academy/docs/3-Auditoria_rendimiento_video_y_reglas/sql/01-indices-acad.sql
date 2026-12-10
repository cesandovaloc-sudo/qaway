-- ============================================================================
-- APLICADO en Supabase Central (2026-12-08) — migración `acad_indexes_phase2`
-- Se añadieron además índices de apoyo a enrollments y certificados.
-- ============================================================================
-- Fase 2 · Índices para las consultas de Academy
--
-- Contexto (verificado contra Supabase Central, 2026-12-07):
--   acad_resources     → solo PK
--   acad_lessons       → idx_acad_lessons_module (module_id)
--   acad_modules       → idx_acad_modules_course (course_id)
--
-- Estas consultas son las que más se repiten en las pantallas de estudiante:
--   * recursos filtrados por curso / lección
--   * lecciones publicadas de un módulo ordenadas por sort_order
--   * módulos de un curso ordenados por sort_order
--
-- Los índices son aditivos y seguros para producción. Se aplican con una
-- migración revisada, nunca desde la app.
-- ============================================================================

-- Recursos por curso (CourseHub, Resources global).
create index if not exists idx_acad_resources_course
  on public.acad_resources (course_id);

-- Recursos por lección (pestaña Recursos de la lección).
create index if not exists idx_acad_resources_lesson
  on public.acad_resources (lesson_id);

-- Lecciones de un módulo publicado, ya ordenadas por sort_order.
-- Evita el sort en memoria de getCourseBySlug / getCourseProgress.
create index if not exists idx_acad_lessons_module_status_order
  on public.acad_lessons (module_id, status, sort_order);

-- Módulos de un curso ordenados por sort_order.
create index if not exists idx_acad_modules_course_order
  on public.acad_modules (course_id, sort_order);

-- Recomendado tras crear índices (opcional, no bloqueante):
-- analyze public.acad_resources;
-- analyze public.acad_lessons;
-- analyze public.acad_modules;
