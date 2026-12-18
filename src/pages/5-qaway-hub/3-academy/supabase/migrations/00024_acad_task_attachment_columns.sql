-- Aplicada en Supabase Central (qrusdsqgygfolxfrafyd) el 2026-12-18.
-- Nombre remoto: 20261218123000_acad_task_attachment_columns
-- Permite que el docente adjunte un archivo por tarea sin crear tabla ni bucket nuevo.
-- La ruta se guarda como interna del bucket privado acad_resources y se resuelve
-- a URL firmada en lectura, igual que los recursos de lección.

alter table public.acad_tasks
  add column if not exists attachment_path text,
  add column if not exists attachment_name text;

comment on column public.acad_tasks.attachment_path is 'Ruta interna en el bucket privado acad_resources del archivo adjunto por el docente a la tarea (formato <course_id>/tasks/<task_id>/...). Resolver a URL firmada en lectura.';
comment on column public.acad_tasks.attachment_name is 'Nombre legible del archivo adjunto por el docente a la tarea.';

-- Rollback (solo si se decide retirar la funcionalidad; ejecutar antes de
-- desplegar el código que aún consulta estas columnas):
--   alter table public.acad_tasks
--     drop column if exists attachment_name,
--     drop column if exists attachment_path;
-- Los archivos ya subidos en acad_resources/<course_id>/tasks/ quedan en Storage
-- y deben retirarse con supabase.storage.from('acad_resources').remove([...])
-- desde la app o con una limpieza manual controlada.
