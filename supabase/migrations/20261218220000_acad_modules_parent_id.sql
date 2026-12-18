-- Habilita jerarquía de 3 niveles tipo Coursera en Qaway Academy:
--   Nivel 1: acad_modules (parent_id IS NULL)   -> Módulo raíz
--   Nivel 2: acad_modules (parent_id = root.id) -> Submódulo / Subtema (2.1, 2.2)
--   Nivel 3: acad_lessons (module_id = node.id) -> Ítem (1 video / lectura / quiz / tarea)
--
-- 100% compatible hacia atrás: los módulos actuales quedan con parent_id IS NULL.

ALTER TABLE public.acad_modules
  ADD COLUMN IF NOT EXISTS parent_id uuid NULL
    REFERENCES public.acad_modules(id) ON DELETE CASCADE;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'acad_modules_no_self_parent'
      AND conrelid = 'public.acad_modules'::regclass
  ) THEN
    ALTER TABLE public.acad_modules
      ADD CONSTRAINT acad_modules_no_self_parent
        CHECK (parent_id IS DISTINCT FROM id);
  END IF;
END
$$;

CREATE INDEX IF NOT EXISTS idx_acad_modules_parent_id
  ON public.acad_modules (parent_id)
  WHERE parent_id IS NOT NULL;

CREATE OR REPLACE FUNCTION public.acad_modules_validate_parent()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
DECLARE
  v_parent_course_id uuid;
  v_parent_parent_id uuid;
BEGIN
  IF NEW.parent_id IS NULL THEN
    RETURN NEW;
  END IF;

  IF NEW.parent_id = NEW.id THEN
    RAISE EXCEPTION 'Un módulo no puede ser padre de sí mismo';
  END IF;

  SELECT course_id, parent_id
    INTO v_parent_course_id, v_parent_parent_id
  FROM public.acad_modules
  WHERE id = NEW.parent_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'El módulo padre indicado no existe';
  END IF;

  IF v_parent_course_id <> NEW.course_id THEN
    RAISE EXCEPTION 'El submódulo debe pertenecer al mismo curso que su módulo padre';
  END IF;

  IF v_parent_parent_id IS NOT NULL THEN
    RAISE EXCEPTION 'No se permite anidar más de 2 niveles de módulos (Módulo → Submódulo)';
  END IF;

  IF TG_OP = 'UPDATE' AND EXISTS (
    SELECT 1
    FROM public.acad_modules
    WHERE parent_id = NEW.id
  ) THEN
    RAISE EXCEPTION 'No se puede convertir en submódulo a un módulo que ya tiene submódulos hijos';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_acad_modules_validate_parent ON public.acad_modules;

CREATE TRIGGER trg_acad_modules_validate_parent
  BEFORE INSERT OR UPDATE OF parent_id, course_id
  ON public.acad_modules
  FOR EACH ROW
  EXECUTE FUNCTION public.acad_modules_validate_parent();
