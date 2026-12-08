-- PROPUESTA EN BORRADOR (SIN EJECUTAR)
-- Objetivo: Migrar esquema de Qaway Academy hacia Supabase Central (qrusdsqgygfolxfrafyd)
-- Estándar: docs/13-Estandar_creacion_apps_hub (prefijo acad_*, RLS TO authenticated, identidad única public.users)
-- Nota: No colisiona con public.payments ni public.users existentes en Central.

CREATE TABLE IF NOT EXISTS public.acad_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  description text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.acad_courses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid REFERENCES public.tenants(id) ON DELETE SET NULL,
  instructor_id uuid REFERENCES public.users(id) ON DELETE SET NULL,
  category_id uuid REFERENCES public.acad_categories(id) ON DELETE SET NULL,
  title text NOT NULL,
  slug text NOT NULL UNIQUE,
  description text,
  thumbnail_url text,
  price_pen numeric(10,2) NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  level text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.acad_modules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id uuid NOT NULL REFERENCES public.acad_courses(id) ON DELETE CASCADE,
  title text NOT NULL,
  position integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.acad_lessons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  module_id uuid NOT NULL REFERENCES public.acad_modules(id) ON DELETE CASCADE,
  title text NOT NULL,
  content text,
  video_url text,
  transcript text,
  duration_seconds integer NOT NULL DEFAULT 0,
  position integer NOT NULL DEFAULT 0,
  is_free_preview boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.acad_enrollments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid REFERENCES public.tenants(id) ON DELETE SET NULL,
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  course_id uuid NOT NULL REFERENCES public.acad_courses(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'cancelled')),
  enrolled_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, course_id)
);

CREATE TABLE IF NOT EXISTS public.acad_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  lesson_id uuid NOT NULL REFERENCES public.acad_lessons(id) ON DELETE CASCADE,
  watched_seconds integer NOT NULL DEFAULT 0,
  completion_ratio numeric(5,4) NOT NULL DEFAULT 0,
  completed boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, lesson_id)
);

CREATE TABLE IF NOT EXISTS public.acad_resources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lesson_id uuid NOT NULL REFERENCES public.acad_lessons(id) ON DELETE CASCADE,
  title text NOT NULL,
  resource_type text NOT NULL,
  file_path text NOT NULL,
  external_url text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.acad_quizzes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lesson_id uuid NOT NULL REFERENCES public.acad_lessons(id) ON DELETE CASCADE,
  title text NOT NULL,
  passing_score integer NOT NULL DEFAULT 70,
  max_attempts integer NOT NULL DEFAULT 3,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.acad_quiz_questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  quiz_id uuid NOT NULL REFERENCES public.acad_quizzes(id) ON DELETE CASCADE,
  question_text text NOT NULL,
  options jsonb NOT NULL DEFAULT '[]'::jsonb,
  correct_index integer NOT NULL,
  explanation text,
  position integer NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS public.acad_quiz_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  quiz_id uuid NOT NULL REFERENCES public.acad_quizzes(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  answers jsonb NOT NULL DEFAULT '{}'::jsonb,
  score integer NOT NULL DEFAULT 0,
  passed boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.acad_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lesson_id uuid NOT NULL REFERENCES public.acad_lessons(id) ON DELETE CASCADE,
  title text NOT NULL,
  instructions text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.acad_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id uuid NOT NULL REFERENCES public.acad_tasks(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  submission_url text,
  notes text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'needs_changes')),
  feedback text,
  reviewed_by uuid REFERENCES public.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.acad_certificates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  course_id uuid NOT NULL REFERENCES public.acad_courses(id) ON DELETE CASCADE,
  certificate_code text NOT NULL UNIQUE,
  certificate_url text,
  issued_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, course_id)
);

CREATE TABLE IF NOT EXISTS public.acad_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  course_id uuid NOT NULL REFERENCES public.acad_courses(id) ON DELETE CASCADE,
  amount_pen numeric(10,2) NOT NULL DEFAULT 0,
  method text,
  receipt_path text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.acad_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.acad_courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.acad_modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.acad_lessons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.acad_enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.acad_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.acad_resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.acad_quizzes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.acad_quiz_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.acad_quiz_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.acad_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.acad_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.acad_certificates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.acad_payments ENABLE ROW LEVEL SECURITY;

-- Nota: En la migración final se completan las políticas RLS por tabla,
-- revocación explícita de anon en tablas privadas y RPCs server-side
-- (acad_update_lesson_progress, acad_grade_quiz_attempt, acad_enroll_after_payment).
